import { databaseDate } from '../../helpers/database_values.js'
import db from '@adonisjs/lucid/services/db'
import AppException from '#exceptions/app_exception'
import { refundValidator } from '#validators/commerce'
import { actorColumns, requireRefundLimit } from '../orders/commerce_rules.js'
import { lockOrder, requireAdmin } from '../orders/commerce_database.js'

// Records independently confirmed manual refunds; no gateway is called.
export default class RefundService {
  async request(input: unknown, adminId: number) {
    const data = await refundValidator.validate(input)
    const initial = await db.from('payments').where('id', data.paymentId).first()
    if (!initial) throw new AppException('PAYMENT_NOT_FOUND', 'Payment not found', 404)
    return db.transaction(async (trx) => {
      const { order, items } = await lockOrder(trx, initial.order_id)
      await requireAdmin(trx, adminId, 'refund.request')
      const payment = await trx
        .from('payments')
        .where('id', data.paymentId)
        .forUpdate()
        .firstOrFail()
      const operationKey = `refund:${adminId}:${data.operationKey}`
      const existing = await trx.from('refunds').where('operation_key', operationKey).first()
      if (existing) {
        const allocations = await trx.from('refund_allocations').where('refund_id', existing.id)
        const canonical = (values: { kind: string; orderItemId?: number; amount: string }[]) =>
          JSON.stringify(
            values.map((value) => `${value.kind}:${value.orderItemId ?? ''}:${value.amount}`).sort()
          )
        if (
          existing.payment_id !== data.paymentId ||
          String(existing.amount) !== data.amount ||
          existing.reason !== data.reason ||
          (existing.return_id ?? undefined) !== data.returnId ||
          canonical(
            allocations.map((value) => ({
              kind: value.kind,
              orderItemId: value.order_item_id ?? undefined,
              amount: String(value.amount),
            }))
          ) !== canonical(data.allocations)
        ) {
          throw new AppException(
            'IDEMPOTENCY_CONFLICT',
            'This refund key was used for different contents'
          )
        }
        return existing
      }
      if (
        data.allocations.reduce((sum, value) => sum + BigInt(value.amount), 0n) !==
        BigInt(data.amount)
      ) {
        throw new AppException(
          'REFUND_ALLOCATION_INVALID',
          'Allocations must equal the refund amount',
          422
        )
      }
      if (data.returnId) {
        const returned = await trx
          .from('returns')
          .where('id', data.returnId)
          .where('order_id', order.id)
          .first()
        if (!returned)
          throw new AppException('RETURN_NOT_FOUND', 'Return not found for this order', 404)
      }
      const pending = await trx
        .from('refunds')
        .where('payment_id', payment.id)
        .whereIn('status', ['pending', 'processing'])
      const reserved = pending.reduce((sum, value) => sum + BigInt(value.amount), 0n)
      requireRefundLimit(
        String(payment.received_amount),
        (BigInt(payment.refunded_amount) + reserved).toString(),
        data.amount
      )
      const previous = await trx
        .from('refund_allocations')
        .join('refunds', 'refund_allocations.refund_id', 'refunds.id')
        .where('refunds.order_id', order.id)
        .whereIn('refunds.status', ['pending', 'processing', 'completed'])
        .select(
          'refund_allocations.kind',
          'refund_allocations.order_item_id',
          'refund_allocations.amount'
        )
      const totals = new Map<string, bigint>()
      for (const allocation of [
        ...previous.map((value) => ({
          kind: value.kind,
          orderItemId: value.order_item_id,
          amount: String(value.amount),
        })),
        ...data.allocations,
      ]) {
        if ((allocation.kind === 'item') !== !!allocation.orderItemId)
          throw new AppException(
            'REFUND_ALLOCATION_INVALID',
            'Only item allocations may reference an order item',
            422
          )
        const key = `${allocation.kind}:${allocation.orderItemId ?? ''}`
        const total = (totals.get(key) ?? 0n) + BigInt(allocation.amount)
        totals.set(key, total)
        const limit =
          allocation.kind === 'item'
            ? items.find((item) => item.id === allocation.orderItemId)?.line_total
            : allocation.kind === 'shipping'
              ? order.delivery_fee
              : payment.received_amount
        if (limit === undefined || total > BigInt(limit))
          throw new AppException(
            'REFUND_ALLOCATION_INVALID',
            'The allocation exceeds the refundable amount',
            422
          )
      }
      const [refund] = await trx
        .table('refunds')
        .insert({
          order_id: order.id,
          payment_id: payment.id,
          return_id: data.returnId ?? null,
          amount: data.amount,
          operation_key: operationKey,
          reason: data.reason,
        })
        .returning('*')
      for (const allocation of data.allocations) {
        await trx.table('refund_allocations').insert({
          refund_id: refund.id,
          order_id: order.id,
          order_item_id: allocation.orderItemId ?? null,
          kind: allocation.kind,
          amount: allocation.amount,
        })
      }
      await trx
        .from('payments')
        .where('id', payment.id)
        .update({ status: 'refund_pending', updated_at: databaseDate(new Date()) })
      await trx
        .from('orders')
        .where('id', order.id)
        .update({ payment_status: 'refund_pending', updated_at: databaseDate(new Date()) })
      return refund
    })
  }

  async complete(refundId: number, adminId: number, providerReference: string) {
    if (!providerReference.trim() || providerReference.length > 160)
      throw new AppException('INVALID_REFERENCE', 'Provide the verified refund reference', 422)
    const initial = await db.from('refunds').where('id', refundId).first()
    if (!initial) throw new AppException('REFUND_NOT_FOUND', 'Refund not found', 404)
    return db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, initial.order_id)
      await requireAdmin(trx, adminId, 'refund.complete')
      const payment = await trx
        .from('payments')
        .where('id', initial.payment_id)
        .forUpdate()
        .firstOrFail()
      const refund = await trx.from('refunds').where('id', refundId).forUpdate().firstOrFail()
      if (refund.status === 'completed') {
        if (refund.provider_reference !== providerReference.trim())
          throw new AppException(
            'IDEMPOTENCY_CONFLICT',
            'The completed refund has a different reference'
          )
        return refund
      }
      if (!['pending', 'processing'].includes(refund.status))
        throw new AppException('REFUND_STATE_INVALID', 'This refund cannot be completed')
      requireRefundLimit(
        String(payment.received_amount),
        String(payment.refunded_amount),
        String(refund.amount)
      )
      const refunded = BigInt(payment.refunded_amount) + BigInt(refund.amount)
      const status =
        refunded === BigInt(payment.received_amount) ? 'refunded' : 'partially_refunded'
      const now = new Date()
      await trx
        .from('refunds')
        .where('id', refund.id)
        .update({
          status: 'completed',
          processed_by: adminId,
          processed_at: databaseDate(now),
          provider_reference: providerReference.trim(),
          updated_at: databaseDate(now),
        })
      const anotherPending = await trx
        .from('refunds')
        .where('payment_id', payment.id)
        .whereIn('status', ['pending', 'processing'])
        .first()
      const summary = anotherPending ? 'refund_pending' : status
      await trx
        .from('payments')
        .where('id', payment.id)
        .update({
          refunded_amount: refunded.toString(),
          status: summary,
          updated_at: databaseDate(now),
        })
      await trx
        .from('orders')
        .where('id', order.id)
        .update({
          payment_status: summary,
          payment_resolution_required: order.payment_resolution_required && status !== 'refunded',
          updated_at: databaseDate(now),
        })
      await trx.table('payment_events').insert({
        payment_id: payment.id,
        operation_key: `refund-complete:${refund.id}`,
        from_status: payment.status,
        to_status: summary,
        amount: refund.amount,
        ...actorColumns({ type: 'admin', id: adminId }),
      })
      return { ...refund, status: 'completed' }
    })
  }
}

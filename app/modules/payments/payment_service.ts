import { databaseDate, encodeJson, decodeJson, readDate } from '../../helpers/database_values.js'
import { timingSafeEqual } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import AppException from '#exceptions/app_exception'
import { paymentReviewValidator, paymentSubmissionValidator } from '#validators/commerce'
import { actorColumns, requireLiveHold, sha256, type Actor } from '../orders/commerce_rules.js'
import { expireLocked, lockOrder, requireAdmin, type Trx } from '../orders/commerce_database.js'

export type OrderIdentity = { userId: number } | { accessCredential: string }

function authorize(order: Record<string, unknown>, identity: OrderIdentity) {
  const allowed =
    'userId' in identity
      ? identity.userId === order.user_id
      : timingSafeEqual(
          Buffer.from(sha256(identity.accessCredential)),
          Buffer.from(String(order.access_token_hash))
        )
  if (!allowed) throw new AppException('FORBIDDEN', 'This action is not permitted', 403)
}

async function event(
  trx: Trx,
  paymentId: number,
  key: string,
  from: string,
  to: string,
  actor: Actor,
  amount = '0',
  note?: string
) {
  await trx.table('payment_events').insert({
    payment_id: paymentId,
    operation_key: key,
    from_status: from,
    to_status: to,
    amount,
    note: note ?? null,
    ...actorColumns(actor),
  })
}

export default class PaymentService {
  async submit(input: unknown, identity: OrderIdentity, privateProofKey?: string) {
    const data = await paymentSubmissionValidator.validate(input)
    return db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, data.orderId)
      authorize(order, identity)
      const payment = await trx
        .from('payments')
        .where('order_id', order.id)
        .where('is_active', true)
        .forUpdate()
        .firstOrFail()
      const method = await trx.from('payment_methods').where('id', payment.method_id).firstOrFail()
      const duplicate = await trx
        .from('payment_submissions')
        .where('method_id', method.id)
        .where('transaction_ref', data.transactionRef)
        .first()
      if (duplicate) {
        if (duplicate.payment_id !== payment.id)
          throw new AppException('PAYMENT_REFERENCE_USED', 'This reference cannot be used again')
        return duplicate
      }
      const now = new Date()
      requireLiveHold(order.reservation_expires_at, now)
      if (
        order.status !== 'pending_confirmation' ||
        method.kind !== 'manual' ||
        !['pending', 'rejected'].includes(payment.status)
      ) {
        throw new AppException(
          'PAYMENT_STATE_INVALID',
          'This order cannot accept a payment submission'
        )
      }
      const [submission] = await trx
        .table('payment_submissions')
        .insert({
          payment_id: payment.id,
          method_id: method.id,
          transaction_ref: data.transactionRef,
          sender_number: data.senderNumber ?? null,
          proof_key: privateProofKey ?? null,
          submitted_at: databaseDate(now),
        })
        .returning('*')
      if (!order.initial_submission_at) {
        const policy = decodeJson<{ submittedHours: number }>(order.reservation_policy_snapshot)
        const expiresAt = new Date(
          Math.max(
            readDate(order.reservation_expires_at).getTime(),
            now.getTime() + policy.submittedHours * 3600000
          )
        )
        await trx
          .from('orders')
          .where('id', order.id)
          .update({
            initial_submission_at: databaseDate(now),
            reservation_expires_at: databaseDate(expiresAt),
            updated_at: databaseDate(now),
          })
        await trx
          .from('inventory_reservations')
          .where('order_id', order.id)
          .where('status', 'active')
          .update({ expires_at: databaseDate(expiresAt), updated_at: databaseDate(now) })
      }
      await trx
        .from('payments')
        .where('id', payment.id)
        .update({ status: 'submitted', updated_at: databaseDate(now) })
      await trx
        .from('orders')
        .where('id', order.id)
        .update({ payment_status: 'submitted', updated_at: databaseDate(now) })
      await event(
        trx,
        payment.id,
        `submit:${submission.id}`,
        payment.status,
        'submitted',
        'userId' in identity
          ? { type: 'customer', id: identity.userId }
          : { type: 'system', action: 'guest_payment_submission' }
      )
      return submission
    })
  }

  async review(input: unknown, adminId: number) {
    const data = await paymentReviewValidator.validate(input)
    const initial = await db
      .from('payment_submissions')
      .join('payments', 'payment_submissions.payment_id', 'payments.id')
      .where('payment_submissions.id', data.submissionId)
      .select('payments.order_id')
      .first()
    if (!initial)
      throw new AppException('SUBMISSION_NOT_FOUND', 'Payment submission not found', 404)
    return db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, initial.order_id)
      await requireAdmin(trx, adminId, 'payment.verify')
      const submission = await trx
        .from('payment_submissions')
        .where('id', data.submissionId)
        .forUpdate()
        .firstOrFail()
      const payment = await trx
        .from('payments')
        .where('id', submission.payment_id)
        .forUpdate()
        .firstOrFail()
      if (submission.review_status !== 'pending') {
        if (submission.review_status !== data.decision)
          throw new AppException(
            'PAYMENT_ALREADY_REVIEWED',
            'This submission has already been reviewed'
          )
        return payment
      }
      if (!payment.is_active || payment.status !== 'submitted')
        throw new AppException('PAYMENT_STATE_INVALID', 'The payment is no longer awaiting review')
      const now = new Date()
      await expireLocked(trx, order, now)
      const approved = data.decision === 'approved'
      if (
        approved &&
        (!data.receivedAmount || BigInt(data.receivedAmount) !== BigInt(payment.amount))
      ) {
        throw new AppException(
          'PAYMENT_AMOUNT_MISMATCH',
          'Verify the full order amount before approving payment',
          422
        )
      }
      const status = approved ? 'verified' : 'rejected'
      const late = order.status === 'cancelled' || readDate(order.reservation_expires_at) <= now
      await trx
        .from('payment_submissions')
        .where('id', submission.id)
        .update({
          review_status: data.decision,
          reviewed_by: adminId,
          reviewed_at: databaseDate(now),
          review_note: data.note,
          updated_at: databaseDate(now),
        })
      await trx
        .from('payments')
        .where('id', payment.id)
        .update({
          status,
          received_amount: approved ? payment.amount : '0',
          received_at: databaseDate(approved ? now : null),
          transaction_ref: approved ? submission.transaction_ref : null,
          updated_at: databaseDate(now),
        })
      await trx
        .from('orders')
        .where('id', order.id)
        .update({
          payment_status: status,
          payment_resolution_required: approved && late,
          updated_at: databaseDate(now),
        })
      await event(
        trx,
        payment.id,
        `review:${submission.id}`,
        payment.status,
        status,
        { type: 'admin', id: adminId },
        approved ? String(payment.amount) : '0',
        data.note
      )
      return { ...payment, status }
    })
  }

  async switchMethod(orderId: number, methodId: number, identity: OrderIdentity) {
    return db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, orderId)
      authorize(order, identity)
      requireLiveHold(order.reservation_expires_at, new Date())
      const payment = await trx
        .from('payments')
        .where('order_id', orderId)
        .where('is_active', true)
        .forUpdate()
        .firstOrFail()
      if (
        order.status !== 'pending_confirmation' ||
        payment.status !== 'rejected' ||
        BigInt(payment.received_amount) !== 0n
      ) {
        throw new AppException(
          'PAYMENT_STATE_INVALID',
          'Only rejected unpaid orders may change payment method'
        )
      }
      const method = await trx
        .from('payment_methods')
        .where('id', methodId)
        .where('is_active', true)
        .first()
      if (!method)
        throw new AppException('PAYMENT_METHOD_UNAVAILABLE', 'Payment method unavailable', 422)
      if (method.kind === 'cod') {
        const zone = await trx
          .from('delivery_zones')
          .where('id', decodeJson<{ zoneId: number }>(order.delivery_snapshot).zoneId)
          .where('is_active', true)
          .first()
        if (!zone?.cod_available)
          throw new AppException(
            'DELIVERY_UNAVAILABLE',
            'COD is unavailable for this delivery zone',
            422
          )
      }
      await trx
        .from('payments')
        .where('id', payment.id)
        .update({ is_active: false, status: 'superseded', updated_at: databaseDate(new Date()) })
      const [replacement] = await trx
        .table('payments')
        .insert({
          order_id: orderId,
          method_id: method.id,
          method_snapshot: encodeJson({
            code: method.code,
            kind: method.kind,
            instructions: decodeJson(method.instructions),
          }),
          amount: order.total,
          status: method.kind === 'cod' ? 'unpaid' : 'pending',
        })
        .returning('*')
      await trx
        .from('orders')
        .where('id', orderId)
        .update({
          payment_status: replacement.status,
          payment_instructions_snapshot: encodeJson(decodeJson(method.instructions)),
          updated_at: databaseDate(new Date()),
        })
      await event(
        trx,
        payment.id,
        `supersede:${payment.id}`,
        'rejected',
        'superseded',
        'userId' in identity
          ? { type: 'customer', id: identity.userId }
          : { type: 'system', action: 'guest_payment_switch' }
      )
      return replacement
    })
  }

  async collectCod(orderId: number, receivedAmount: string, adminId: number) {
    if (!/^(0|[1-9]\d{0,17})$/.test(receivedAmount))
      throw new AppException('INVALID_AMOUNT', 'Invalid collected amount', 422)
    return db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, orderId)
      await requireAdmin(trx, adminId, 'payment.collect')
      const payment = await trx
        .from('payments')
        .where('order_id', orderId)
        .where('is_active', true)
        .forUpdate()
        .firstOrFail()
      const method = await trx.from('payment_methods').where('id', payment.method_id).firstOrFail()
      if (
        method.kind !== 'cod' ||
        !['shipped', 'delivered'].includes(order.status) ||
        BigInt(receivedAmount) !== BigInt(payment.amount)
      ) {
        throw new AppException(
          'PAYMENT_STATE_INVALID',
          'Confirm COD receipt against the shipped order amount'
        )
      }
      if (payment.status === 'collected') return payment
      if (payment.status !== 'unpaid')
        throw new AppException('PAYMENT_STATE_INVALID', 'This payment cannot be collected')
      const now = new Date()
      await trx
        .from('payments')
        .where('id', payment.id)
        .update({
          status: 'collected',
          received_amount: payment.amount,
          received_at: databaseDate(now),
          updated_at: databaseDate(now),
        })
      await trx
        .from('orders')
        .where('id', orderId)
        .update({ payment_status: 'collected', updated_at: databaseDate(now) })
      await event(
        trx,
        payment.id,
        `cod:${payment.id}`,
        'unpaid',
        'collected',
        { type: 'admin', id: adminId },
        String(payment.amount)
      )
      return { ...payment, status: 'collected' }
    })
  }
}

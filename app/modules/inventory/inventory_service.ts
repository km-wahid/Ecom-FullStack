import { databaseDate } from '../../helpers/database_values.js'
import { timingSafeEqual } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import InventoryMovement from '#models/inventory_movement'
import AppException from '#exceptions/app_exception'
import { actorColumns, requireLiveHold, sha256, type Actor } from '../orders/commerce_rules.js'
import {
  expireLocked,
  history,
  lockOrder,
  requireAdmin,
  restoreSoldStock,
} from '../orders/commerce_database.js'
import { stockAdjustmentValidator } from '#validators/commerce'

export default class InventoryService {
  async adjust(input: unknown, adminId: number) {
    const data = await stockAdjustmentValidator.validate(input)
    if (data.changeQty === 0)
      throw new AppException('INVALID_ADJUSTMENT', 'Quantity change must not be zero', 422)
    return db.transaction(async (trx) => {
      const variant = await trx
        .from('product_variants')
        .where('id', data.variantId)
        .forUpdate()
        .first()
      if (!variant) throw new AppException('VARIANT_NOT_FOUND', 'Variant not found', 404)
      await requireAdmin(trx, adminId, 'inventory.adjust')
      const key = `adjust:${adminId}:${data.operationKey}`
      const previous = await InventoryMovement.query({ client: trx })
        .where('operation_key', key)
        .first()
      if (previous) {
        if (
          previous.variantId !== data.variantId ||
          previous.changeQty !== data.changeQty ||
          previous.note !== data.note
        ) {
          throw new AppException(
            'IDEMPOTENCY_CONFLICT',
            'This operation key was used for a different adjustment'
          )
        }
        return previous
      }
      if (variant.stock_qty + data.changeQty < variant.reserved_qty) {
        throw new AppException(
          'STOCK_RESERVED',
          'Resolve reserved stock before reducing physical stock'
        )
      }
      if (variant.stock_qty + data.changeQty > 2147483647) {
        throw new AppException('STOCK_LIMIT', 'Stock quantity exceeds the supported range', 422)
      }
      await trx
        .from('product_variants')
        .where('id', variant.id)
        .update({
          stock_qty: variant.stock_qty + data.changeQty,
          updated_at: databaseDate(new Date()),
        })
      return InventoryMovement.create(
        {
          variantId: variant.id,
          changeQty: data.changeQty,
          reason: 'adjustment',
          operationKey: key,
          note: data.note,
          actorType: 'admin',
          actorAdminId: adminId,
        },
        { client: trx }
      )
    })
  }

  async confirm(orderId: number, adminId: number, note?: string) {
    return db.transaction(async (trx) => {
      const { order, variants, items } = await lockOrder(trx, orderId)
      await requireAdmin(trx, adminId, 'order.confirm')
      if (order.status === 'confirmed') return order
      if (order.status !== 'pending_confirmation' || order.payment_resolution_required) {
        throw new AppException('ORDER_STATE_INVALID', 'This order cannot be confirmed')
      }
      const now = new Date()
      requireLiveHold(order.reservation_expires_at, now)
      const method = await trx
        .from('payments')
        .join('payment_methods', 'payments.method_id', 'payment_methods.id')
        .where('payments.order_id', orderId)
        .where('payments.is_active', true)
        .select('payment_methods.kind', 'payments.status')
        .first()
      if (!method || (method.kind === 'manual' && method.status !== 'verified')) {
        throw new AppException('PAYMENT_REQUIRED', 'Verify advance payment before confirmation')
      }
      const holds = await trx
        .from('inventory_reservations')
        .where('order_id', orderId)
        .whereIn('status', ['active', 'consumed'])
        .orderBy('variant_id')
      if (holds.length !== variants.length)
        throw new AppException(
          'RESERVATION_INVALID',
          'The order no longer has all stock reservations'
        )
      for (const hold of holds) {
        requireLiveHold(hold.expires_at, now)
        const item = items.find((row) => row.variant_id === hold.variant_id)
        const variant = variants.find((row) => row.id === hold.variant_id)
        if (
          !item ||
          !variant ||
          item.quantity !== hold.quantity ||
          (hold.status === 'active' &&
            (variant.reserved_qty < hold.quantity || variant.stock_qty < hold.quantity))
        )
          throw new AppException(
            'RESERVATION_INVALID',
            'The order no longer has matching stock reservations'
          )
        if (hold.status === 'consumed') continue
        await trx
          .from('product_variants')
          .where('id', hold.variant_id)
          .update({
            stock_qty: trx.raw('stock_qty - ?', [hold.quantity]),
            reserved_qty: trx.raw('reserved_qty - ?', [hold.quantity]),
            updated_at: databaseDate(now),
          })
        await trx.table('inventory_movements').insert({
          variant_id: hold.variant_id,
          order_id: orderId,
          change_qty: -hold.quantity,
          reason: 'sale',
          operation_key: `sale:${orderId}:${hold.variant_id}`,
          ...actorColumns({ type: 'admin', id: adminId }),
        })
      }
      await trx
        .from('inventory_reservations')
        .where('order_id', orderId)
        .where('status', 'active')
        .update({
          status: 'consumed',
          released_at: databaseDate(now),
          updated_at: databaseDate(now),
        })
      await trx
        .from('orders')
        .where('id', orderId)
        .update({
          status: 'confirmed',
          confirmed_at: databaseDate(now),
          updated_at: databaseDate(now),
        })
      await history(trx, orderId, order.status, 'confirmed', { type: 'admin', id: adminId }, note)
      return { ...order, status: 'confirmed' }
    })
  }

  async cancel(
    orderId: number,
    actor: Exclude<Actor, { type: 'system' }> | { type: 'guest'; accessCredential: string },
    note: string
  ) {
    return db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, orderId)
      if (actor.type === 'admin') await requireAdmin(trx, actor.id, 'order.cancel')
      else if (actor.type === 'customer' && order.user_id !== actor.id)
        throw new AppException('FORBIDDEN', 'This action is not permitted', 403)
      else if (
        actor.type === 'guest' &&
        (order.user_id !== null ||
          !timingSafeEqual(
            Buffer.from(sha256(actor.accessCredential)),
            Buffer.from(String(order.access_token_hash))
          ))
      )
        throw new AppException('FORBIDDEN', 'This action is not permitted', 403)
      const auditActor: Actor =
        actor.type === 'guest' ? { type: 'system', action: 'guest_cancellation' } : actor
      if (order.status === 'cancelled') return
      const eligible =
        actor.type === 'admin'
          ? ['pending_confirmation', 'confirmed', 'processing', 'shipped'].includes(order.status)
          : order.status === 'pending_confirmation'
      if (!eligible) {
        throw new AppException('ORDER_STATE_INVALID', 'This order can no longer be cancelled')
      }
      const now = new Date()
      const holds = await trx
        .from('inventory_reservations')
        .where('order_id', orderId)
        .orderBy('variant_id')
      for (const hold of holds) {
        if (hold.status === 'active') {
          await trx
            .from('product_variants')
            .where('id', hold.variant_id)
            .decrement('reserved_qty', hold.quantity)
        } else if (hold.status === 'consumed') {
          await restoreSoldStock(trx, hold, auditActor)
        }
      }
      await trx
        .from('inventory_reservations')
        .where('order_id', orderId)
        .whereIn('status', ['active', 'consumed'])
        .update({
          status: 'released',
          released_at: databaseDate(now),
          updated_at: databaseDate(now),
        })
      const received = await trx
        .from('payments')
        .where('order_id', orderId)
        .whereColumn('received_amount', '>', 'refunded_amount')
        .first()
      await trx
        .from('orders')
        .where('id', orderId)
        .update({
          status: 'cancelled',
          cancelled_at: databaseDate(now),
          payment_resolution_required: !!received,
          updated_at: databaseDate(now),
        })
      await history(trx, orderId, order.status, 'cancelled', auditActor, note)
    })
  }

  async expire(limit = 100) {
    const candidates = await db
      .from('orders')
      .where('status', 'pending_confirmation')
      .where('reservation_expires_at', '<=', databaseDate(new Date()))
      .orderBy('id')
      .limit(limit)
    let expired = 0
    for (const candidate of candidates) {
      expired += await db.transaction(async (trx) => {
        const { order } = await lockOrder(trx, candidate.id)
        return (await expireLocked(trx, order, new Date())) ? 1 : 0
      })
    }
    return expired
  }
}

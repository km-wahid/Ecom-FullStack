import { databaseDate, readDate } from '../../helpers/database_values.js'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import AppException from '#exceptions/app_exception'
import { actorColumns, type Actor } from './commerce_rules.js'

import { legacyGrants } from '../accounts/permission_catalog.js'

export type Trx = TransactionClientContract

export async function requireAdmin(trx: Trx, adminId: number, permission: string) {
  const admin = await trx
    .from('admins')
    .where('id', adminId)
    .where('status', 'active')
    .whereNull('deleted_at')
    .first()
  if (!admin) throw new AppException('FORBIDDEN', 'This action is not permitted', 403)
  if (admin.is_super_admin) return
  const granted = await trx
    .from('admin_roles')
    .join('role_permissions', 'admin_roles.role_id', 'role_permissions.role_id')
    .join('permissions', 'role_permissions.permission_id', 'permissions.id')
    .where('admin_roles.admin_id', adminId)
    .whereIn('permissions.key', [
      permission,
      ...Object.keys(legacyGrants).filter((key) => legacyGrants[key].includes(permission)),
    ])
    .first()
  if (!granted) throw new AppException('FORBIDDEN', 'This action is not permitted', 403)
}

export async function lockOrder(trx: Trx, orderId: number) {
  const items = await trx.from('order_items').where('order_id', orderId).orderBy('variant_id')
  const variants = items.length
    ? await trx
        .from('product_variants')
        .whereIn(
          'id',
          items.map((item) => item.variant_id)
        )
        .orderBy('id')
        .forUpdate()
    : []
  const order = await trx.from('orders').where('id', orderId).forUpdate().first()
  if (!order) throw new AppException('ORDER_NOT_FOUND', 'Order not found', 404)
  return { order, variants, items }
}

export async function history(
  trx: Trx,
  orderId: number,
  from: string | null,
  to: string,
  actor: Actor,
  note?: string
) {
  await trx.table('order_status_history').insert({
    order_id: orderId,
    from_status: from,
    to_status: to,
    note: note ?? null,
    ...actorColumns(actor),
  })
}

export async function restoreSoldStock(
  trx: Trx,
  hold: { variant_id: number; order_id: number; quantity: number },
  actor: Actor
) {
  const updated = await trx
    .from('product_variants')
    .where('id', hold.variant_id)
    .where('stock_qty', '<=', 2147483647 - hold.quantity)
    .increment('stock_qty', hold.quantity)
  if (!updated)
    throw new AppException('STOCK_LIMIT', 'Stock restoration exceeds the supported range', 409)
  await trx.table('inventory_movements').insert({
    variant_id: hold.variant_id,
    order_id: hold.order_id,
    change_qty: hold.quantity,
    reason: 'cancellation',
    operation_key: `cancel:${hold.order_id}:${hold.variant_id}`,
    ...actorColumns(actor),
  })
}

// Caller holds the variant lock. This releases holds without taking an order lock.
export async function reclaimVariant(trx: Trx, variantId: number, now: Date) {
  const expired = await trx
    .from('inventory_reservations')
    .join('orders', 'orders.id', 'inventory_reservations.order_id')
    .where('inventory_reservations.variant_id', variantId)
    .where('orders.status', 'pending_confirmation')
    .whereIn('inventory_reservations.status', ['active', 'consumed'])
    .where('inventory_reservations.expires_at', '<=', databaseDate(now))
    .select('inventory_reservations.*')
  if (!expired.length) return 0
  const quantity = expired.reduce((sum, hold) => sum + hold.quantity, 0)
  await trx
    .from('inventory_reservations')
    .whereIn(
      'id',
      expired.map((hold) => hold.id)
    )
    .update({ status: 'expired', released_at: databaseDate(now), updated_at: databaseDate(now) })
  const reserved = expired
    .filter((hold) => hold.status === 'active')
    .reduce((sum, hold) => sum + hold.quantity, 0)
  if (reserved)
    await trx.from('product_variants').where('id', variantId).decrement('reserved_qty', reserved)
  for (const hold of expired) {
    if (hold.status === 'consumed')
      await restoreSoldStock(trx, hold, { type: 'system', action: 'reservation_expiry' })
  }
  return quantity
}

export async function expireLocked(trx: Trx, order: Record<string, unknown>, now: Date) {
  if (
    order.status !== 'pending_confirmation' ||
    readDate(order.reservation_expires_at as string | Date).getTime() > now.getTime()
  )
    return false
  const holds = await trx
    .from('inventory_reservations')
    .where('order_id', Number(order.id))
    .where('status', 'active')
    .orderBy('variant_id')
  for (const hold of holds) {
    if (hold.status === 'consumed')
      await restoreSoldStock(trx, hold, { type: 'system', action: 'reservation_expiry' })
    else
      await trx
        .from('product_variants')
        .where('id', hold.variant_id)
        .decrement('reserved_qty', hold.quantity)
  }
  await trx
    .from('inventory_reservations')
    .where('order_id', Number(order.id))
    .where('status', 'active')
    .update({ status: 'expired', released_at: databaseDate(now), updated_at: databaseDate(now) })
  const received = await trx
    .from('payments')
    .where('order_id', Number(order.id))
    .whereColumn('received_amount', '>', 'refunded_amount')
    .first()
  await trx
    .from('orders')
    .where('id', Number(order.id))
    .update({
      status: 'cancelled',
      cancelled_at: databaseDate(now),
      payment_resolution_required: !!received,
      updated_at: databaseDate(now),
    })
  await history(trx, Number(order.id), 'pending_confirmation', 'cancelled', {
    type: 'system',
    action: 'reservation_expiry',
  })
  return true
}

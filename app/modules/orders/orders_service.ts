import { timingSafeEqual } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { requireActive } from '../accounts/accounts_service.js'
import Order from '#models/order'
import PaymentMethod from '#models/payment_method'
import AppException from '#exceptions/app_exception'
import InventoryService from '../inventory/inventory_service.js'
import { history, lockOrder, requireAdmin } from './commerce_database.js'
import { sha256 } from './commerce_rules.js'
import { databaseDate, decodeJson } from '../../helpers/database_values.js'
export type OrderReader = { userId: number; phone?: string } | { accessCredential: string }
type Filters = {
  page?: number
  perPage?: number
  status?: string
  q?: string
  phone?: string
  from?: DateTime
  to?: DateTime
}
export default class OrdersService {
  paymentMethods() {
    return PaymentMethod.query()
      .where('kind', 'cod')
      .where('is_active', true)
      .select('id', 'code', 'name')
      .orderBy('id')
  }
  list(filters: Filters, userId?: number) {
    const query = Order.query()
    if (userId !== undefined) query.where('user_id', userId)
    if (filters.status === 'confirmed') query.whereIn('status', ['confirmed', 'processing'])
    else if (filters.status === 'cancelled')
      query.whereIn('status', ['cancelled', 'delivery_failed'])
    else if (filters.status) query.where('status', filters.status)
    if (filters.phone) query.whereRaw("contact_snapshot->>'phone' = ?", [filters.phone])
    const from = filters.from?.toISODate()
    const to = filters.to?.toISODate()
    if (from && to && from > to)
      throw new AppException(
        'ORDER_DATE_RANGE_INVALID',
        'Start date must be on or before end date',
        422
      )
    if (from)
      query.where(
        'placed_at',
        '>=',
        databaseDate(DateTime.fromISO(from, { zone: 'Asia/Dhaka' }).toJSDate())
      )
    if (to)
      query.where(
        'placed_at',
        '<',
        databaseDate(DateTime.fromISO(to, { zone: 'Asia/Dhaka' }).plus({ days: 1 }).toJSDate())
      )
    if (filters.q) {
      const term = `%${filters.q.replace(/[\\%_]/g, '\\$&')}%`
      const digits = filters.q.replace(/[\s()+-]/g, '')
      const phoneTerm = /^01[3-9]\d{8}$/.test(digits)
        ? `+88${digits}`
        : /^8801[3-9]\d{8}$/.test(digits)
          ? `+${digits}`
          : null
      query.where((q) =>
        q
          .whereRaw("lower(order_no) like lower(?) escape '\\'", [term])
          .orWhereRaw("lower(contact_snapshot->>'name') like lower(?) escape '\\'", [term])
          .orWhereRaw("contact_snapshot->>'phone' like ? escape '\\'", [phoneTerm ?? term])
      )
    }
    return query
      .select(
        'id',
        'public_id',
        'order_no',
        'currency',
        'subtotal',
        'discount',
        'delivery_fee',
        'tax',
        'total',
        'status',
        'payment_status',
        'reservation_expires_at',
        'placed_at',
        'confirmed_at',
        'cancelled_at',
        'updated_at',
        ...(userId === undefined ? ['contact_snapshot'] : [])
      )
      .orderBy('placed_at', 'desc')
      .orderBy('id', 'desc')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  private details() {
    return Order.query()
      .preload('payments', (rows) =>
        rows.select('id', 'order_id', 'method_snapshot').orderBy('id', 'desc').limit(1)
      )
      .preload('items', (rows) => rows.orderBy('id'))
      .preload('statusHistory', (rows) => rows.orderBy('id'))
  }
  private byReference(publicId: string, query = Order.query()) {
    const reference = publicId.toUpperCase()
    return reference.startsWith('ORDER') || reference.startsWith('CS-')
      ? query.where(
          'order_no',
          reference.startsWith('CS-') ? `CS-${publicId.slice(3).toLowerCase()}` : reference
        )
      : query.where('public_id', publicId.toLowerCase())
  }

  async claim(publicId: string, userId: number, credential: string) {
    await db.transaction(async (trx) => {
      const unavailable = () =>
        new AppException('ORDER_NOT_FOUND', 'No matching guest order can be claimed', 404)
      const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
      if (!user) throw unavailable()
      requireActive(user)
      const order = await this.byReference(publicId, Order.query({ client: trx }))
        .forUpdate()
        .first()
      if (
        !order ||
        !timingSafeEqual(Buffer.from(sha256(credential)), Buffer.from(order.accessTokenHash))
      )
        throw unavailable()
      if (order.userId === user.id) return
      if (order.userId !== null) throw unavailable()
      const contact = decodeJson(order.contactSnapshot) as { phone?: string; email?: string }
      if (
        !(user.phoneVerifiedAt && user.phone === contact.phone) &&
        !(user.emailVerifiedAt && user.email === contact.email)
      )
        throw unavailable()
      await order.merge({ userId: user.id }).save()
    })
    return this.read(publicId, { userId })
  }

  async read(publicId: string, reader: OrderReader) {
    const order = await this.byReference(publicId).first()
    const allowed =
      order &&
      ('userId' in reader
        ? order.userId === reader.userId &&
          (!reader.phone || (order.contactSnapshot as { phone?: string }).phone === reader.phone)
        : order.userId === null &&
          timingSafeEqual(
            Buffer.from(sha256(reader.accessCredential)),
            Buffer.from(order.accessTokenHash)
          ))
    if (!order || !allowed) throw new AppException('ORDER_NOT_FOUND', 'Order not found', 404)
    await order.load((loader) => {
      loader.load('payments', (rows) =>
        rows.select('id', 'order_id', 'method_snapshot').orderBy('id', 'desc').limit(1)
      )
      loader.load('items', (rows) => rows.orderBy('id'))
      loader.load('statusHistory', (rows) => rows.orderBy('id'))
    })
    return order
  }
  async adminRead(id: number) {
    const order = await this.details().where('id', id).first()
    if (!order) throw new AppException('ORDER_NOT_FOUND', 'Order not found', 404)
    return order
  }
  async cancel(publicId: string, reader: OrderReader, reason: string) {
    const order = await this.read(publicId, reader)
    await new InventoryService().cancel(
      order.id,
      'userId' in reader
        ? { type: 'customer', id: reader.userId }
        : { type: 'guest', accessCredential: reader.accessCredential },
      reason
    )
    return this.read(publicId, reader)
  }
  async confirm(id: number, adminId: number, note?: string) {
    await new InventoryService().confirm(id, adminId, note)
    return this.adminRead(id)
  }
  async cancelByAdmin(id: number, adminId: number, note: string) {
    await new InventoryService().cancel(id, { type: 'admin', id: adminId }, note)
    return this.adminRead(id)
  }
  async updateStatus(
    id: number,
    adminId: number,
    status: 'confirmed' | 'shipping' | 'delivered' | 'cancelled',
    note?: string
  ) {
    if (status === 'confirmed') return this.confirm(id, adminId, note)
    if (status === 'cancelled') {
      if (!note)
        throw new AppException(
          'ORDER_CANCELLATION_REASON_REQUIRED',
          'Enter a cancellation reason',
          422
        )
      return this.cancelByAdmin(id, adminId, note)
    }
    const next = status === 'shipping' ? 'shipped' : 'delivered'
    await db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, id)
      await requireAdmin(trx, adminId, 'order.update_status')
      if (order.status === next) return
      const permitted =
        next === 'shipped'
          ? ['confirmed', 'processing'].includes(order.status)
          : order.status === 'shipped'
      if (!permitted)
        throw new AppException(
          'ORDER_STATE_INVALID',
          'This order cannot move to the selected status',
          409
        )
      await trx
        .from('orders')
        .where('id', id)
        .update({ status: next, updated_at: databaseDate(new Date()) })
      await history(trx, id, order.status, next, { type: 'admin', id: adminId }, note)
    })
    return this.adminRead(id)
  }
  async process(id: number, adminId: number, note: string) {
    await db.transaction(async (trx) => {
      const { order } = await lockOrder(trx, id)
      await requireAdmin(trx, adminId, 'order.process')
      if (order.status === 'processing') return
      if (order.status !== 'confirmed')
        throw new AppException(
          'ORDER_STATE_INVALID',
          'Only confirmed orders can enter processing',
          409
        )
      await trx
        .from('orders')
        .where('id', id)
        .update({ status: 'processing', updated_at: databaseDate(DateTime.utc().toJSDate()) })
      await history(trx, id, 'confirmed', 'processing', { type: 'admin', id: adminId }, note)
    })
    return this.adminRead(id)
  }
}

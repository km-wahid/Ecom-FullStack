import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import OrderItem from '#models/order_item'
import Order from '#models/order'
import Refund from '#models/refund'

export default class RefundAllocation extends BaseModel {
  static table = 'refund_allocations'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare refundId: number

  @column()
  declare orderId: number

  @column()
  declare orderItemId: number | null

  @column()
  declare kind: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare amount: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Refund, { foreignKey: 'refundId' })
  declare refund: BelongsTo<typeof Refund>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => OrderItem, { foreignKey: 'orderItemId' })
  declare orderItem: BelongsTo<typeof OrderItem>
}

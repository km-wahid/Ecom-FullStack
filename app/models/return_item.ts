import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import OrderItem from '#models/order_item'
import Order from '#models/order'
import ReturnRequest from '#models/return_request'

export default class ReturnItem extends BaseModel {
  static table = 'return_items'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare returnId: number

  @column()
  declare orderItemId: number

  @column()
  declare orderId: number

  @column()
  declare quantity: number

  @column()
  declare sellableQuantity: number

  @column()
  declare conditionNote: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => ReturnRequest, { foreignKey: 'returnId' })
  declare return: BelongsTo<typeof ReturnRequest>

  @belongsTo(() => OrderItem, { foreignKey: 'orderItemId' })
  declare orderItem: BelongsTo<typeof OrderItem>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>
}

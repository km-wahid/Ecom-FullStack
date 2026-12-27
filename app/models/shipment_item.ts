import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import OrderItem from '#models/order_item'
import Order from '#models/order'
import Shipment from '#models/shipment'

export default class ShipmentItem extends BaseModel {
  static table = 'shipment_items'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare shipmentId: number

  @column()
  declare orderItemId: number

  @column()
  declare orderId: number

  @column()
  declare quantity: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Shipment, { foreignKey: 'shipmentId' })
  declare shipment: BelongsTo<typeof Shipment>

  @belongsTo(() => OrderItem, { foreignKey: 'orderItemId' })
  declare orderItem: BelongsTo<typeof OrderItem>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>
}

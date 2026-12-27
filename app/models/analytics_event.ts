import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import OrderItem from '#models/order_item'
import Order from '#models/order'
import Product from '#models/product'

export default class AnalyticsEvent extends BaseModel {
  static table = 'analytics_events'

  @column({ isPrimary: true, consume: (value: string | number | bigint) => String(value) })
  declare id: string

  @column()
  declare eventId: string

  @column()
  declare eventType: string

  @column({ serializeAs: null })
  declare sessionHash: string | null

  @column()
  declare productId: number | null

  @column()
  declare placement: string | null

  @column()
  declare orderId: number | null

  @column()
  declare orderItemId: number | null

  @column({ prepare: encodeJson, consume: decodeJson })
  declare metadata: Record<string, unknown> | unknown[] | null

  @column.dateTime()
  declare occurredAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => OrderItem, { foreignKey: 'orderItemId' })
  declare orderItem: BelongsTo<typeof OrderItem>
}

import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Order from '#models/order'

export default class CheckoutIdempotency extends BaseModel {
  static table = 'checkout_idempotency'

  @column({ isPrimary: true })
  declare id: number

  @column({ serializeAs: null })
  declare ownerHash: string

  @column()
  declare key: string

  @column({ serializeAs: null })
  declare requestHash: string

  @column()
  declare orderId: number | null

  @column.dateTime()
  declare expiresAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>
}

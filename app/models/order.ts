import { encodeJson, decodeJson } from '../helpers/database_values.js'
import OrderStatusHistory from '#models/order_status_history'
import InventoryReservation from '#models/inventory_reservation'
import Payment from '#models/payment'
import OrderItem from '#models/order_item'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class Order extends BaseModel {
  static table = 'orders'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare publicId: string

  @column()
  declare orderNo: string

  @column()
  declare userId: number | null

  @column({ serializeAs: null })
  declare accessTokenHash: string

  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare contactSnapshot: Record<string, unknown> | unknown[]

  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare shippingSnapshot: Record<string, unknown> | unknown[]

  @column({ prepare: encodeJson, consume: decodeJson })
  declare deliverySnapshot: Record<string, unknown> | unknown[]

  @column({ prepare: encodeJson, consume: decodeJson })
  declare paymentInstructionsSnapshot: Record<string, unknown> | unknown[]

  @column()
  declare currency: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare subtotal: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare discount: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare deliveryFee: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare tax: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare total: string

  @column()
  declare status: string

  @column()
  declare paymentStatus: string

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare paymentResolutionRequired: boolean

  @column.dateTime()
  declare reservationExpiresAt: DateTime

  @column.dateTime()
  declare initialSubmissionAt: DateTime | null

  @column({ prepare: encodeJson, consume: decodeJson })
  declare reservationPolicySnapshot: Record<string, unknown> | unknown[]

  @column.dateTime()
  declare placedAt: DateTime

  @column.dateTime()
  declare confirmedAt: DateTime | null

  @column.dateTime()
  declare cancelledAt: DateTime | null

  @column.dateTime()
  declare anonymizedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @hasMany(() => OrderItem, { foreignKey: 'orderId' })
  declare items: HasMany<typeof OrderItem>

  @hasMany(() => Payment, { foreignKey: 'orderId' })
  declare payments: HasMany<typeof Payment>

  @hasMany(() => InventoryReservation, { foreignKey: 'orderId' })
  declare reservations: HasMany<typeof InventoryReservation>

  @hasMany(() => OrderStatusHistory, { foreignKey: 'orderId' })
  declare statusHistory: HasMany<typeof OrderStatusHistory>
}

import { encodeJson, decodeJson } from '../helpers/database_values.js'
import PaymentEvent from '#models/payment_event'
import PaymentSubmission from '#models/payment_submission'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Order from '#models/order'
import PaymentMethod from '#models/payment_method'

export default class Payment extends BaseModel {
  static table = 'payments'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare orderId: number

  @column()
  declare methodId: number

  @column({ prepare: encodeJson, consume: decodeJson })
  declare methodSnapshot: Record<string, unknown> | unknown[]

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare amount: string

  @column()
  declare currency: string

  @column()
  declare status: string

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare receivedAmount: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare refundedAmount: string

  @column()
  declare transactionRef: string | null

  @column.dateTime()
  declare receivedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => PaymentMethod, { foreignKey: 'methodId' })
  declare method: BelongsTo<typeof PaymentMethod>

  @hasMany(() => PaymentSubmission, { foreignKey: 'paymentId' })
  declare submissions: HasMany<typeof PaymentSubmission>

  @hasMany(() => PaymentEvent, { foreignKey: 'paymentId' })
  declare events: HasMany<typeof PaymentEvent>
}

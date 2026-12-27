import RefundAllocation from '#models/refund_allocation'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Order from '#models/order'
import Payment from '#models/payment'
import ReturnRequest from '#models/return_request'

export default class Refund extends BaseModel {
  static table = 'refunds'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare orderId: number

  @column()
  declare paymentId: number

  @column()
  declare returnId: number | null

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare amount: string

  @column()
  declare status: string

  @column()
  declare operationKey: string

  @column()
  declare reason: string

  @column()
  declare processedBy: number | null

  @column.dateTime()
  declare processedAt: DateTime | null

  @column()
  declare providerReference: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => Payment, { foreignKey: 'paymentId' })
  declare payment: BelongsTo<typeof Payment>

  @belongsTo(() => ReturnRequest, { foreignKey: 'returnId' })
  declare return: BelongsTo<typeof ReturnRequest>

  @belongsTo(() => Admin, { foreignKey: 'processedBy' })
  declare processedByActor: BelongsTo<typeof Admin>

  @hasMany(() => RefundAllocation, { foreignKey: 'refundId' })
  declare allocations: HasMany<typeof RefundAllocation>
}

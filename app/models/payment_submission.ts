import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import PaymentMethod from '#models/payment_method'
import Payment from '#models/payment'

export default class PaymentSubmission extends BaseModel {
  static table = 'payment_submissions'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare paymentId: number

  @column()
  declare methodId: number

  @column({ serializeAs: null })
  declare senderNumber: string | null

  @column()
  declare transactionRef: string

  @column({ serializeAs: null })
  declare proofKey: string | null

  @column.dateTime()
  declare submittedAt: DateTime

  @column()
  declare reviewStatus: string

  @column()
  declare reviewedBy: number | null

  @column.dateTime()
  declare reviewedAt: DateTime | null

  @column()
  declare reviewNote: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Payment, { foreignKey: 'paymentId' })
  declare payment: BelongsTo<typeof Payment>

  @belongsTo(() => PaymentMethod, { foreignKey: 'methodId' })
  declare method: BelongsTo<typeof PaymentMethod>

  @belongsTo(() => Admin, { foreignKey: 'reviewedBy' })
  declare reviewedByActor: BelongsTo<typeof Admin>
}

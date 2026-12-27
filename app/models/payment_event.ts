import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Payment from '#models/payment'
import User from '#models/user'

export default class PaymentEvent extends BaseModel {
  static table = 'payment_events'

  @column({ isPrimary: true, consume: (value: string | number | bigint) => String(value) })
  declare id: string

  @column()
  declare paymentId: number

  @column()
  declare operationKey: string

  @column()
  declare fromStatus: string | null

  @column()
  declare toStatus: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare amount: string

  @column()
  declare note: string | null

  @column()
  declare actorType: string

  @column()
  declare actorAdminId: number | null

  @column()
  declare actorUserId: number | null

  @column()
  declare systemAction: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Payment, { foreignKey: 'paymentId' })
  declare payment: BelongsTo<typeof Payment>

  @belongsTo(() => Admin, { foreignKey: 'actorAdminId' })
  declare actorAdmin: BelongsTo<typeof Admin>

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actorUser: BelongsTo<typeof User>
}

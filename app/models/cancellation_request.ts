import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Order from '#models/order'
import User from '#models/user'

export default class CancellationRequest extends BaseModel {
  static table = 'cancellation_requests'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare orderId: number

  @column()
  declare reason: string

  @column()
  declare status: string

  @column()
  declare decidedBy: number | null

  @column.dateTime()
  declare decidedAt: DateTime | null

  @column()
  declare decisionNote: string | null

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

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => Admin, { foreignKey: 'decidedBy' })
  declare decidedByActor: BelongsTo<typeof Admin>

  @belongsTo(() => Admin, { foreignKey: 'actorAdminId' })
  declare actorAdmin: BelongsTo<typeof Admin>

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actorUser: BelongsTo<typeof User>
}

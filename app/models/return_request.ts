import ReturnItem from '#models/return_item'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Order from '#models/order'

export default class ReturnRequest extends BaseModel {
  static table = 'returns'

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

  @column.dateTime()
  declare receivedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => Admin, { foreignKey: 'decidedBy' })
  declare decidedByActor: BelongsTo<typeof Admin>

  @hasMany(() => ReturnItem, { foreignKey: 'returnId' })
  declare items: HasMany<typeof ReturnItem>
}

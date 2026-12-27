import { encodeJson, decodeJson } from '../helpers/database_values.js'
import SupportMessage from '#models/support_message'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Order from '#models/order'
import User from '#models/user'

export default class SupportTicket extends BaseModel {
  static table = 'support_tickets'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare publicId: string

  @column()
  declare userId: number | null

  @column()
  declare orderId: number | null

  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare contactSnapshot: Record<string, unknown> | unknown[]

  @column()
  declare subject: string

  @column()
  declare status: string

  @column()
  declare assignedTo: number | null

  @column.dateTime()
  declare closedAt: DateTime | null

  @column.dateTime()
  declare anonymizedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => Admin, { foreignKey: 'assignedTo' })
  declare assignedToActor: BelongsTo<typeof Admin>

  @hasMany(() => SupportMessage, { foreignKey: 'ticketId' })
  declare messages: HasMany<typeof SupportMessage>
}

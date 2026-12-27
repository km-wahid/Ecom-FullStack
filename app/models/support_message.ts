import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import SupportTicket from '#models/support_ticket'
import User from '#models/user'

export default class SupportMessage extends BaseModel {
  static table = 'support_messages'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare ticketId: number

  @column()
  declare body: string

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isInternal: boolean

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

  @belongsTo(() => SupportTicket, { foreignKey: 'ticketId' })
  declare ticket: BelongsTo<typeof SupportTicket>

  @belongsTo(() => Admin, { foreignKey: 'actorAdminId' })
  declare actorAdmin: BelongsTo<typeof Admin>

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actorUser: BelongsTo<typeof User>
}

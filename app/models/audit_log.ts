import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import User from '#models/user'

export default class AuditLog extends BaseModel {
  static table = 'audit_logs'

  @column({ isPrimary: true, consume: (value: string | number | bigint) => String(value) })
  declare id: string

  @column()
  declare action: string

  @column()
  declare targetType: string

  @column()
  declare targetId: string

  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare oldValues: Record<string, unknown> | unknown[] | null

  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare newValues: Record<string, unknown> | unknown[] | null

  @column()
  declare requestId: string | null

  @column({ serializeAs: null })
  declare ip: string | null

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

  @belongsTo(() => Admin, { foreignKey: 'actorAdminId' })
  declare actorAdmin: BelongsTo<typeof Admin>

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actorUser: BelongsTo<typeof User>
}

import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'

export default class Setting extends BaseModel {
  static table = 'settings'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare key: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare value: Record<string, unknown> | unknown[]

  @column()
  declare updatedBy: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Admin, { foreignKey: 'updatedBy' })
  declare updatedByActor: BelongsTo<typeof Admin>
}

import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class OutboxEvent extends BaseModel {
  static table = 'outbox_events'

  @column({ isPrimary: true, consume: (value: string | number | bigint) => String(value) })
  declare id: string

  @column()
  declare eventId: string

  @column()
  declare type: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare payload: Record<string, unknown> | unknown[]

  @column()
  declare status: string

  @column()
  declare attempts: number

  @column.dateTime()
  declare availableAt: DateTime

  @column.dateTime()
  declare lockedUntil: DateTime | null

  @column.dateTime()
  declare processedAt: DateTime | null

  @column()
  declare lastErrorCode: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

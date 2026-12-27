import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class SearchEvent extends BaseModel {
  static table = 'search_events'

  @column({ isPrimary: true, consume: (value: string | number | bigint) => String(value) })
  declare id: string

  @column()
  declare eventId: string

  @column({ serializeAs: null })
  declare sessionHash: string | null

  @column()
  declare normalizedTerm: string

  @column()
  declare resultCount: number

  @column.dateTime()
  declare occurredAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

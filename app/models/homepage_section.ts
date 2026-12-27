import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Collection from '#models/collection'

export default class HomepageSection extends BaseModel {
  static table = 'homepage_sections'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare key: string

  @column()
  declare title: string

  @column()
  declare subtitle: string | null

  @column()
  declare kind: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare selectionRule: Record<string, unknown> | unknown[] | null

  @column()
  declare collectionId: number | null

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column()
  declare sortOrder: number

  @column.dateTime()
  declare startsAt: DateTime | null

  @column.dateTime()
  declare endsAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Collection, { foreignKey: 'collectionId' })
  declare collection: BelongsTo<typeof Collection>
}

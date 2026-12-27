import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class ContentPage extends BaseModel {
  static table = 'content_pages'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare title: string

  @column()
  declare slug: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare body: Record<string, unknown> | unknown[]

  @column()
  declare status: string

  @column.dateTime()
  declare publishedAt: DateTime | null

  @column()
  declare seoTitle: string | null

  @column()
  declare seoDescription: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

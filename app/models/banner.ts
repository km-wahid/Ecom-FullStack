import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class Banner extends BaseModel {
  static table = 'banners'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare title: string

  @column()
  declare imageKey: string

  @column()
  declare mobileImageKey: string | null

  @column()
  declare linkUrl: string

  @column()
  declare position: string

  @column.dateTime()
  declare startsAt: DateTime | null

  @column.dateTime()
  declare endsAt: DateTime | null

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column()
  declare sortOrder: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class Permission extends BaseModel {
  static table = 'permissions'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare key: string

  @column()
  declare module: string

  @column()
  declare description: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

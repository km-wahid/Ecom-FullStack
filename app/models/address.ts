import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import DeliveryArea from '#models/delivery_area'
import User from '#models/user'

export default class Address extends BaseModel {
  static table = 'addresses'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number

  @column()
  declare label: string

  @column()
  declare recipientName: string

  @column()
  declare phone: string

  @column()
  declare areaId: number

  @column()
  declare addressLine: string

  @column()
  declare landmark: string | null

  @column()
  declare postalCode: string | null

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isDefault: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @belongsTo(() => DeliveryArea, { foreignKey: 'areaId' })
  declare area: BelongsTo<typeof DeliveryArea>
}

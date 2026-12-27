import AttributeValue from '#models/attribute_value'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class Attribute extends BaseModel {
  static table = 'attributes'

  @hasMany(() => AttributeValue, { foreignKey: 'attributeId' })
  declare values: HasMany<typeof AttributeValue>

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare slug: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

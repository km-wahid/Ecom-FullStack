import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Attribute from '#models/attribute'
import Category from '#models/category'

export default class CategoryAttribute extends BaseModel {
  static table = 'category_attributes'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare categoryId: number

  @column()
  declare attributeId: number

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isFilterable: boolean

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isVariantOption: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Category, { foreignKey: 'categoryId' })
  declare category: BelongsTo<typeof Category>

  @belongsTo(() => Attribute, { foreignKey: 'attributeId' })
  declare attribute: BelongsTo<typeof Attribute>
}

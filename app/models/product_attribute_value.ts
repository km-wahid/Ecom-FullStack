import AttributeValue from '#models/attribute_value'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Attribute from '#models/attribute'
import Product from '#models/product'

export default class ProductAttributeValue extends BaseModel {
  static table = 'product_attribute_values'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare productId: number

  @column()
  declare attributeId: number

  @column()
  declare attributeValueId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Attribute, { foreignKey: 'attributeId' })
  declare attribute: BelongsTo<typeof Attribute>

  @belongsTo(() => AttributeValue, { foreignKey: 'attributeValueId' })
  declare attributeValue: BelongsTo<typeof AttributeValue>
}

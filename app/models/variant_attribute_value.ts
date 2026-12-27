import AttributeValue from '#models/attribute_value'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Attribute from '#models/attribute'
import ProductVariant from '#models/product_variant'

export default class VariantAttributeValue extends BaseModel {
  static table = 'variant_attribute_values'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare variantId: number

  @column()
  declare attributeId: number

  @column()
  declare attributeValueId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => ProductVariant, { foreignKey: 'variantId' })
  declare variant: BelongsTo<typeof ProductVariant>

  @belongsTo(() => Attribute, { foreignKey: 'attributeId' })
  declare attribute: BelongsTo<typeof Attribute>

  @belongsTo(() => AttributeValue, { foreignKey: 'attributeValueId' })
  declare attributeValue: BelongsTo<typeof AttributeValue>
}

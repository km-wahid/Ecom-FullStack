import Review from '#models/review'
import OrderItem from '#models/order_item'
import ProductAttributeValue from '#models/product_attribute_value'
import ProductImage from '#models/product_image'
import ProductVariant from '#models/product_variant'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Brand from '#models/brand'
import Category from '#models/category'
import TaxClass from '#models/tax_class'

export default class Product extends BaseModel {
  static table = 'products'

  @hasMany(() => Review, { foreignKey: 'productId' })
  declare reviews: HasMany<typeof Review>

  @hasMany(() => OrderItem, { foreignKey: 'productId' })
  declare orderItems: HasMany<typeof OrderItem>

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare slug: string

  @column()
  declare summary: string | null

  @column()
  declare description: string | null

  @column()
  declare brandId: number | null

  @column()
  declare categoryId: number

  @column()
  declare taxClassId: number | null

  @column()
  declare status: string

  @column.dateTime()
  declare publishedAt: DateTime | null

  @column()
  declare seoTitle: string | null

  @column()
  declare seoDescription: string | null

  @column()
  declare keywords: string

  @column.dateTime()
  declare deletedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Brand, { foreignKey: 'brandId' })
  declare brand: BelongsTo<typeof Brand>

  @belongsTo(() => Category, { foreignKey: 'categoryId' })
  declare category: BelongsTo<typeof Category>

  @belongsTo(() => TaxClass, { foreignKey: 'taxClassId' })
  declare taxClass: BelongsTo<typeof TaxClass>

  @hasMany(() => ProductVariant, { foreignKey: 'productId' })
  declare variants: HasMany<typeof ProductVariant>

  @hasMany(() => ProductAttributeValue, { foreignKey: 'productId' })
  declare attributeValues: HasMany<typeof ProductAttributeValue>

  @hasMany(() => ProductImage, { foreignKey: 'productId' })
  declare images: HasMany<typeof ProductImage>
}

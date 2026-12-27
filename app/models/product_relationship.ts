import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Product from '#models/product'

export default class ProductRelationship extends BaseModel {
  static table = 'product_relationships'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare productId: number

  @column()
  declare relatedProductId: number

  @column()
  declare kind: string

  @column()
  declare sortOrder: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Product, { foreignKey: 'relatedProductId' })
  declare relatedProduct: BelongsTo<typeof Product>
}

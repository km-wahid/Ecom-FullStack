import VariantAttributeValue from '#models/variant_attribute_value'
import InventoryMovement from '#models/inventory_movement'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Product from '#models/product'

export default class ProductVariant extends BaseModel {
  static table = 'product_variants'

  @hasMany(() => VariantAttributeValue, { foreignKey: 'variantId' })
  declare attributeValues: HasMany<typeof VariantAttributeValue>

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare productId: number

  @column()
  declare sku: string

  @column()
  declare optionSignature: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare price: string

  @column({
    consume: (value: string | number | bigint | null) => (value === null ? null : String(value)),
  })
  declare salePrice: string | null

  @column.dateTime()
  declare saleStartsAt: DateTime | null

  @column.dateTime()
  declare saleEndsAt: DateTime | null

  @column({
    consume: (value: string | number | bigint | null) => (value === null ? null : String(value)),
  })
  declare compareAtPrice: string | null

  @column({
    serializeAs: null,
    consume: (value: string | number | bigint | null) => (value === null ? null : String(value)),
  })
  declare costPrice: string | null

  @column()
  declare minPurchaseQty: number

  @column()
  declare maxPurchaseQty: number | null

  @column()
  declare lowStockThreshold: number

  @column()
  declare stockQty: number

  @column()
  declare reservedQty: number

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime()
  declare deletedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>

  @hasMany(() => InventoryMovement, { foreignKey: 'variantId' })
  declare movements: HasMany<typeof InventoryMovement>
}

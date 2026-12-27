import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Order from '#models/order'
import ProductVariant from '#models/product_variant'
import Product from '#models/product'

export default class OrderItem extends BaseModel {
  static table = 'order_items'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare orderId: number

  @column()
  declare variantId: number

  @column()
  declare productId: number

  @column()
  declare productName: string

  @column()
  declare sku: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare optionsSnapshot: Record<string, unknown> | unknown[]

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare unitPrice: string

  @column()
  declare quantity: number

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare discount: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare tax: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare taxSnapshot: Record<string, unknown> | unknown[]

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare lineTotal: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => ProductVariant, { foreignKey: 'variantId' })
  declare variant: BelongsTo<typeof ProductVariant>

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>
}

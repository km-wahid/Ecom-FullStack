import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Coupon from '#models/coupon'
import Product from '#models/product'

export default class CouponProduct extends BaseModel {
  static table = 'coupon_products'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare couponId: number

  @column()
  declare productId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Coupon, { foreignKey: 'couponId' })
  declare coupon: BelongsTo<typeof Coupon>

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>
}

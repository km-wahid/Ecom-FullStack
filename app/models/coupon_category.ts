import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Category from '#models/category'
import Coupon from '#models/coupon'

export default class CouponCategory extends BaseModel {
  static table = 'coupon_categories'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare couponId: number

  @column()
  declare categoryId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Coupon, { foreignKey: 'couponId' })
  declare coupon: BelongsTo<typeof Coupon>

  @belongsTo(() => Category, { foreignKey: 'categoryId' })
  declare category: BelongsTo<typeof Category>
}

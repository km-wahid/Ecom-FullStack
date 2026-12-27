import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Coupon from '#models/coupon'
import User from '#models/user'

export default class CouponCustomer extends BaseModel {
  static table = 'coupon_customers'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare couponId: number

  @column()
  declare userId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Coupon, { foreignKey: 'couponId' })
  declare coupon: BelongsTo<typeof Coupon>

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>
}

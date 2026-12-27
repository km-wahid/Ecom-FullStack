import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Coupon from '#models/coupon'
import Order from '#models/order'
import User from '#models/user'

export default class CouponRedemption extends BaseModel {
  static table = 'coupon_redemptions'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare couponId: number

  @column()
  declare orderId: number

  @column()
  declare userId: number | null

  @column({ serializeAs: null })
  declare guestIdentityHash: string | null

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare discountAmount: string

  @column()
  declare status: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Coupon, { foreignKey: 'couponId' })
  declare coupon: BelongsTo<typeof Coupon>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>
}

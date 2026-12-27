import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class Coupon extends BaseModel {
  static table = 'coupons'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare code: string

  @column()
  declare type: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare value: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare minOrder: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare maxDiscount: string | null

  @column.dateTime()
  declare startsAt: DateTime

  @column.dateTime()
  declare endsAt: DateTime

  @column()
  declare usageLimit: number | null

  @column()
  declare perCustomerLimit: number | null

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

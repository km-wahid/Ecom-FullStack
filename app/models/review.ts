import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import OrderItem from '#models/order_item'
import Product from '#models/product'
import User from '#models/user'

export default class Review extends BaseModel {
  static table = 'reviews'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare productId: number

  @column()
  declare userId: number

  @column()
  declare orderItemId: number

  @column()
  declare rating: number

  @column()
  declare body: string

  @column()
  declare status: string

  @column()
  declare moderatedBy: number | null

  @column.dateTime()
  declare moderatedAt: DateTime | null

  @column()
  declare moderationNote: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @belongsTo(() => OrderItem, { foreignKey: 'orderItemId' })
  declare orderItem: BelongsTo<typeof OrderItem>

  @belongsTo(() => Admin, { foreignKey: 'moderatedBy' })
  declare moderatedByActor: BelongsTo<typeof Admin>
}

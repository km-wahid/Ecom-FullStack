import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Product from '#models/product'
import Wishlist from '#models/wishlist'

export default class WishlistItem extends BaseModel {
  static table = 'wishlist_items'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare wishlistId: number

  @column()
  declare productId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Wishlist, { foreignKey: 'wishlistId' })
  declare wishlist: BelongsTo<typeof Wishlist>

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>
}

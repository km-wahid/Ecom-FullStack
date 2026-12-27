import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Wishlist from '#models/wishlist'
import WishlistItem from '#models/wishlist_item'
import AppException from '#exceptions/app_exception'
import ProductsService from '../catalog/products_service.js'
import { requireActive } from '../accounts/accounts_service.js'
export default class SavedProductsService {
  resolve(ids: number[]) {
    return new ProductsService().cardsByIds(ids)
  }
  async list(userId: number) {
    const wishlist = await Wishlist.findBy('userId', userId)
    if (!wishlist) return []
    const items = await WishlistItem.query().where('wishlist_id', wishlist.id).orderBy('id', 'desc')
    return this.resolve(items.map((item) => item.productId))
  }
  async add(userId: number, ids: number[], strict = true) {
    const visible = await this.resolve(ids)
    if (strict && visible.length !== ids.length)
      throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    await db.transaction(async (trx) => {
      const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
      if (!user) throw new AppException('UNAUTHENTICATED', 'Sign in again', 401)
      requireActive(user)
      let wishlist = await Wishlist.query({ client: trx }).where('user_id', userId).first()
      wishlist ??= await Wishlist.create({ userId }, { client: trx })
      const items = await WishlistItem.query({ client: trx }).where('wishlist_id', wishlist.id)
      const additions = visible.filter(
        (product) => !items.some((item) => item.productId === product.id)
      )
      if (items.length + additions.length > 100)
        throw new AppException('WISHLIST_LIMIT', 'A wishlist supports at most 100 products', 422)
      for (const product of additions)
        await WishlistItem.create(
          { wishlistId: wishlist.id, productId: product.id },
          { client: trx }
        )
    })
    return this.list(userId)
  }
  async remove(userId: number, productId?: number) {
    await db.transaction(async (trx) => {
      await User.query({ client: trx }).where('id', userId).forUpdate().first()
      const wishlist = await Wishlist.query({ client: trx }).where('user_id', userId).first()
      if (!wishlist) return
      const query = WishlistItem.query({ client: trx }).where('wishlist_id', wishlist.id)
      if (productId !== undefined) query.where('product_id', productId)
      await query.delete()
    })
  }
}

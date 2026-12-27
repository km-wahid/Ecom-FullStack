import { createHash, randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Cart from '#models/cart'
import CartItem from '#models/cart_item'
import User from '#models/user'
import ProductVariant from '#models/product_variant'
import AppException from '#exceptions/app_exception'
import ProductsService from '../catalog/products_service.js'
import { currentPrice } from '../catalog/catalog_rules.js'
import { requireActive } from '../accounts/accounts_service.js'

export type CartOwner =
  { userId: number; guestToken?: never } | { guestToken: string; userId?: never }
export const guestHash = (token: string) => createHash('sha256').update(token).digest('hex')
export type CartLine = {
  id: number
  productId: number
  productName: string
  productSlug: string
  variantId: number
  sku: string
  quantity: number
  minQuantity: number
  maxQuantity: number | null
  availableQuantity: number
  unitPrice: string
  lineTotal: string
  issue: string | null
}
export type CartView = {
  publicId: string | null
  expiresAt: string | null
  items: CartLine[]
  itemCount: number
  subtotal: string
  currency: 'BDT'
  canCheckout: boolean
}
export default class CartService {
  private async customer(userId: number, trx: TransactionClientContract) {
    const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
    if (!user) throw new AppException('UNAUTHENTICATED', 'Sign in again', 401)
    requireActive(user)
  }
  private query(owner: CartOwner, trx?: TransactionClientContract) {
    const query = Cart.query(trx ? { client: trx } : {}).where('status', 'active')
    return owner.userId
      ? query.where('user_id', owner.userId)
      : query.where('guest_token_hash', guestHash(owner.guestToken!))
  }
  private async active(owner: CartOwner, trx: TransactionClientContract, create: boolean) {
    if (owner.userId) await this.customer(owner.userId, trx)
    let cart = await this.query(owner, trx).forUpdate().first()
    if (cart && cart.expiresAt <= DateTime.utc()) {
      await cart.merge({ status: 'expired' }).save()
      cart = null
    }
    if (!cart && create) {
      // Guest hashes remain unique even for expired carts; retire the old credential before reuse.
      if (owner.guestToken) {
        const previous = await Cart.query({ client: trx })
          .where('guest_token_hash', guestHash(owner.guestToken))
          .forUpdate()
          .first()
        if (previous) {
          if (previous.status === 'merged' || previous.status === 'converted')
            throw new AppException('CART_CREDENTIAL_EXPIRED', 'Start a new guest session', 409)
          await CartItem.query({ client: trx }).where('cart_id', previous.id).delete()
          cart = await previous
            .merge({ status: 'active', expiresAt: DateTime.utc().plus({ days: 30 }) })
            .save()
        }
      }
      cart ??= await Cart.create(
        {
          publicId: randomUUID(),
          userId: owner.userId ?? null,
          guestTokenHash: owner.guestToken ? guestHash(owner.guestToken) : null,
          status: 'active',
          expiresAt: DateTime.utc().plus({ days: 30 }),
        },
        { client: trx }
      )
    }
    return cart
  }
  private async variant(id: number, trx?: TransactionClientContract) {
    const query = ProductVariant.query(trx ? { client: trx } : {})
      .where('id', id)
      .preload('product')
    return query.first()
  }
  private async visibleProductIds(ids: number[], trx?: TransactionClientContract) {
    if (!ids.length) return new Set<number>()
    const query = new ProductsService().publicQuery().whereIn('products.id', ids)
    if (trx) query.useTransaction(trx)
    const products = await query.select('products.id')
    return new Set(products.map((row) => row.id))
  }
  private issue(variant: ProductVariant, quantity: number, visible: boolean) {
    if (!visible || variant.deletedAt || !variant.isActive) return 'PRODUCT_UNAVAILABLE'
    if (quantity < variant.minPurchaseQty) return 'QUANTITY_LIMIT'
    if (quantity > variant.stockQty - variant.reservedQty) return 'INSUFFICIENT_STOCK'
    return null
  }
  async view(owner: CartOwner, trx?: TransactionClientContract): Promise<CartView> {
    const cart = await this.query(owner, trx)
      .where('expires_at', '>', DateTime.utc().toSQL()!)
      .first()
    if (!cart)
      return {
        publicId: null,
        expiresAt: null,
        items: [],
        itemCount: 0,
        subtotal: '0',
        currency: 'BDT',
        canCheckout: false,
      }
    const items = await CartItem.query(trx ? { client: trx } : {})
      .where('cart_id', cart.id)
      .orderBy('id')
      .preload('variant', (variant) => variant.preload('product'))
    const visible = await this.visibleProductIds(
      items.map((item) => item.variant.productId),
      trx
    )
    const now = DateTime.utc()
    const lines = items.map((item) => {
      const variant = item.variant
      const unitPrice = currentPrice(variant, now)
      return {
        id: item.id,
        productId: variant.productId,
        productName: variant.product.name,
        productSlug: variant.product.slug,
        variantId: variant.id,
        sku: variant.sku,
        quantity: item.quantity,
        minQuantity: variant.minPurchaseQty,
        maxQuantity: null,
        availableQuantity: Math.max(0, variant.stockQty - variant.reservedQty),
        unitPrice,
        lineTotal: (BigInt(unitPrice) * BigInt(item.quantity)).toString(),
        issue: this.issue(variant, item.quantity, visible.has(variant.productId)),
      }
    })
    return {
      publicId: cart.publicId,
      expiresAt: cart.expiresAt.toISO(),
      items: lines,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: lines.reduce((sum, line) => sum + BigInt(line.lineTotal), 0n).toString(),
      currency: 'BDT',
      canCheckout: lines.length > 0 && lines.every((line) => !line.issue),
    }
  }
  async add(owner: CartOwner, variantId: number, quantity: number) {
    await db.transaction(async (trx) => {
      const cart = (await this.active(owner, trx, true))!
      const item = await CartItem.query({ client: trx })
        .where('cart_id', cart.id)
        .where('variant_id', variantId)
        .first()
      const variant = await this.variant(variantId, trx)
      if (!variant) throw new AppException('VARIANT_NOT_FOUND', 'Variant not found', 404)
      const next = (item?.quantity ?? 0) + quantity
      const visible = await this.visibleProductIds([variant.productId], trx)
      const issue = this.issue(variant, next, visible.has(variant.productId))
      if (issue || next > 2147483647)
        throw new AppException(
          issue ?? 'QUANTITY_LIMIT',
          'Requested quantity is unavailable or exceeds purchase limits',
          422
        )
      if (item) await item.merge({ quantity: next }).save()
      else {
        const count = await CartItem.query({ client: trx })
          .where('cart_id', cart.id)
          .count('* as total')
          .first()
        if (Number(count?.$extras.total) >= 100)
          throw new AppException('CART_LIMIT', 'A cart supports at most 100 variants', 422)
        await CartItem.create({ cartId: cart.id, variantId, quantity }, { client: trx })
      }
      await cart.merge({ expiresAt: DateTime.utc().plus({ days: 30 }) }).save()
    })
    return this.view(owner)
  }
  async update(owner: CartOwner, id: number, quantity?: number) {
    await db.transaction(async (trx) => {
      const cart = await this.active(owner, trx, false)
      const item = cart
        ? await CartItem.query({ client: trx }).where('cart_id', cart.id).where('id', id).first()
        : null
      if (!item) throw new AppException('CART_ITEM_NOT_FOUND', 'Cart item not found', 404)
      if (quantity === undefined) {
        await item.delete()
        return
      }
      const variant = (await this.variant(item.variantId, trx))!
      const visible = await this.visibleProductIds([variant.productId], trx)
      const issue = this.issue(variant, quantity, visible.has(variant.productId))
      if (issue)
        throw new AppException(
          issue,
          'Requested quantity is unavailable or exceeds purchase limits',
          422
        )
      await item.merge({ quantity }).save()
    })
    return this.view(owner)
  }
  async clear(owner: CartOwner) {
    await db.transaction(async (trx) => {
      const cart = await this.active(owner, trx, false)
      if (cart) await CartItem.query({ client: trx }).where('cart_id', cart.id).delete()
    })
  }
  async merge(userId: number, token: string) {
    const adjustments: {
      variantId: number
      requested: number
      quantity: number
      reason: string
    }[] = []
    await db.transaction(async (trx) => {
      await this.customer(userId, trx)
      const guest = await this.query({ guestToken: token }, trx).forUpdate().first()
      if (!guest || guest.expiresAt <= DateTime.utc()) return
      const customer = (await this.active({ userId }, trx, true))!
      const guestItems = await CartItem.query({ client: trx })
        .where('cart_id', guest.id)
        .orderBy('id')
      const items = await CartItem.query({ client: trx }).where('cart_id', customer.id)
      const variants = guestItems.length
        ? await ProductVariant.query({ client: trx })
            .whereIn(
              'id',
              guestItems.map((item) => item.variantId)
            )
            .preload('product')
        : []
      const visible = await this.visibleProductIds(
        variants.map((variant) => variant.productId),
        trx
      )
      for (const item of guestItems) {
        const variant = variants.find((row) => row.id === item.variantId)!
        const existing = items.find((row) => row.variantId === item.variantId)
        const requested = item.quantity + (existing?.quantity ?? 0)
        const cap = Math.min(2147483647, variant.stockQty - variant.reservedQty)
        let quantity = Math.min(requested, Math.max(0, cap))
        const unavailable =
          !visible.has(variant.productId) ||
          !variant.isActive ||
          !!variant.deletedAt ||
          quantity < variant.minPurchaseQty
        if (unavailable || (!existing && items.length >= 100)) quantity = existing?.quantity ?? 0
        if (quantity !== requested)
          adjustments.push({
            variantId: item.variantId,
            requested,
            quantity,
            reason: unavailable
              ? 'PRODUCT_UNAVAILABLE'
              : items.length >= 100 && !existing
                ? 'CART_LIMIT'
                : 'QUANTITY_LIMIT',
          })
        if (existing && quantity !== existing.quantity) await existing.merge({ quantity }).save()
        else if (!existing && quantity > 0)
          items.push(
            await CartItem.create(
              { cartId: customer.id, variantId: item.variantId, quantity },
              { client: trx }
            )
          )
      }
      await guest.merge({ status: 'merged' }).save()
    })
    return adjustments
  }
}

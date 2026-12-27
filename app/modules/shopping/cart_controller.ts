import type { HttpContext } from '@adonisjs/core/http'
import { cartAddValidator, cartUpdateValidator } from '#validators/shopping'
import { idValidator } from '#validators/catalog'
import CartService from './cart_service.js'
import CartTransformer from './cart_transformer.js'
import { cartOwner } from './cart_identity.js'
export default class CartController {
  private carts = new CartService()
  async show(ctx: HttpContext) {
    return ctx.serialize({
      cart: CartTransformer.transform(await this.carts.view(await cartOwner(ctx))),
    })
  }
  async store(ctx: HttpContext) {
    const { variantId, quantity } = await ctx.request.validateUsing(cartAddValidator)
    return ctx.response.created(
      await ctx.serialize({
        cart: CartTransformer.transform(
          await this.carts.add(await cartOwner(ctx), variantId, quantity)
        ),
      })
    )
  }
  async update(ctx: HttpContext) {
    const { params, quantity } = await ctx.request.validateUsing(cartUpdateValidator)
    return ctx.serialize({
      cart: CartTransformer.transform(
        await this.carts.update(await cartOwner(ctx), params.id, quantity)
      ),
    })
  }
  async destroy(ctx: HttpContext) {
    const { params } = await ctx.request.validateUsing(idValidator)
    await this.carts.update(await cartOwner(ctx), params.id)
    return ctx.response.noContent()
  }
  async clear(ctx: HttpContext) {
    await this.carts.clear(await cartOwner(ctx))
    return ctx.response.noContent()
  }
}

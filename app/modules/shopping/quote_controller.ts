import type { HttpContext } from '@adonisjs/core/http'
import { quoteValidator } from '#validators/delivery'
import QuoteService from './quote_service.js'
import QuoteTransformer from './quote_transformer.js'
import { cartOwner } from './cart_identity.js'
export default class QuoteController {
  async store(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(quoteValidator)
    return ctx.serialize({
      quote: QuoteTransformer.transform(
        await new QuoteService().create(await cartOwner(ctx), input)
      ),
    })
  }
}

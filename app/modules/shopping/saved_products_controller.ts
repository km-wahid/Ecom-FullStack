import type { HttpContext } from '@adonisjs/core/http'
import {
  savedProductsValidator,
  recentProductsValidator,
  wishlistAddValidator,
} from '#validators/shopping'
import { idValidator } from '#validators/catalog'
import ProductTransformer from '../catalog/product_transformer.js'
import SavedProductsService from './saved_products_service.js'
export default class SavedProductsController {
  private saved = new SavedProductsService()
  async index({ auth, serialize }: HttpContext) {
    return serialize({
      products: ProductTransformer.transform(
        await this.saved.list(auth.use('customer').getUserOrFail().id)
      ),
    })
  }
  async store({ request, auth, serialize, response }: HttpContext) {
    const { productId } = await request.validateUsing(wishlistAddValidator)
    return response.created(
      await serialize({
        products: ProductTransformer.transform(
          await this.saved.add(auth.use('customer').getUserOrFail().id, [productId])
        ),
      })
    )
  }
  async merge({ request, auth, serialize }: HttpContext) {
    const { productIds } = await request.validateUsing(savedProductsValidator)
    return serialize({
      products: ProductTransformer.transform(
        await this.saved.add(auth.use('customer').getUserOrFail().id, productIds, false)
      ),
    })
  }
  async destroy({ request, auth, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.saved.remove(auth.use('customer').getUserOrFail().id, params.id)
    return response.noContent()
  }
  async clear({ auth, response }: HttpContext) {
    await this.saved.remove(auth.use('customer').getUserOrFail().id)
    return response.noContent()
  }
  async resolve({ request, serialize }: HttpContext) {
    const { productIds } = await request.validateUsing(savedProductsValidator)
    return serialize({
      products: ProductTransformer.transform(await this.saved.resolve(productIds)),
    })
  }
  async recent({ request, serialize }: HttpContext) {
    const { productIds } = await request.validateUsing(recentProductsValidator)
    return serialize({
      products: ProductTransformer.transform(await this.saved.resolve(productIds)),
    })
  }
}

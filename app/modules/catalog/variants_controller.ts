import type { HttpContext } from '@adonisjs/core/http'
import {
  createVariantValidator,
  updateVariantValidator,
  variantIdValidator,
} from '#validators/catalog'
import ProductsService from './products_service.js'
import AdminVariantTransformer from './admin_variant_transformer.js'

export default class VariantsController {
  private products = new ProductsService()
  async store({ request, serialize, response }: HttpContext) {
    const { params, ...input } = await request.validateUsing(createVariantValidator)
    const variant = await this.products.createVariant(params.id, input)
    return response.created(
      await serialize({ variant: AdminVariantTransformer.transform(variant) })
    )
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(updateVariantValidator)
    return serialize({
      variant: AdminVariantTransformer.transform(
        await this.products.updateVariant(params.id, params.variantId, input)
      ),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(variantIdValidator)
    await this.products.updateVariant(params.id, params.variantId, {}, true)
    return response.noContent()
  }
}

import { recommendationValidator } from '#validators/catalog'
import type { HttpContext } from '@adonisjs/core/http'
import {
  productListValidator,
  adminProductListValidator,
  slugValidator,
  idValidator,
  createProductValidator,
  updateProductValidator,
} from '#validators/catalog'
import ProductsService from './products_service.js'
import ProductTransformer from './product_transformer.js'
import ProductDetailTransformer from './product_detail_transformer.js'
import AdminProductTransformer from './admin_product_transformer.js'

export default class ProductsController {
  private products = new ProductsService()
  async index({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(productListValidator)
    const products = await this.products.list(filters)
    return serialize(ProductTransformer.paginate(products.all(), products.getMeta()))
  }
  async recommendations({ request, serialize }: HttpContext) {
    const { params, limit } = await request.validateUsing(recommendationValidator)
    return serialize({
      products: ProductTransformer.transform(
        await this.products.recommendations(params.slug, limit)
      ),
    })
  }
  async adminIndex({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(adminProductListValidator)
    const products = await this.products.adminList(filters)
    return serialize(AdminProductTransformer.paginate(products.all(), products.getMeta()))
  }
  async show({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(slugValidator)
    return serialize({
      product: ProductDetailTransformer.transform(await this.products.show(params.slug)),
    })
  }
  async adminShow({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    return serialize({
      product: AdminProductTransformer.transform(await this.products.adminShow(params.id)),
    })
  }
  async store({ request, serialize, response }: HttpContext) {
    const input = await request.validateUsing(createProductValidator)
    const product = await this.products.create(input)
    return response.created(
      await serialize({ product: AdminProductTransformer.transform(product) })
    )
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(updateProductValidator)
    return serialize({
      product: AdminProductTransformer.transform(await this.products.update(params.id, input)),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.products.remove(params.id)
    return response.noContent()
  }
}

import type { HttpContext } from '@adonisjs/core/http'
import {
  paginationValidator,
  idValidator,
  createBrandValidator,
  updateBrandValidator,
} from '#validators/catalog'
import BrandsService from './brands_service.js'
import BrandTransformer from './brand_transformer.js'

import { catalogListCacheKey, readPublicCatalog } from './public_catalog_cache.js'

export default class BrandsController {
  private brands = new BrandsService()
  async index({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(paginationValidator)
    return readPublicCatalog('brands', catalogListCacheKey(filters), async () => {
      const brands = await this.brands.list(filters)
      return serialize(BrandTransformer.paginate(brands.all(), brands.getMeta()))
    })
  }
  async adminIndex({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(paginationValidator)
    const brands = await this.brands.list(filters, true)
    return serialize(BrandTransformer.paginate(brands.all(), brands.getMeta()))
  }
  async store({ request, serialize, response }: HttpContext) {
    const input = await request.validateUsing(createBrandValidator)
    const brand = await this.brands.create(input)
    return response.created(await serialize({ brand: BrandTransformer.transform(brand) }))
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(updateBrandValidator)
    return serialize({
      brand: BrandTransformer.transform(await this.brands.update(params.id, input)),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.brands.remove(params.id)
    return response.noContent()
  }
}

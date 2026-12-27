import type { HttpContext } from '@adonisjs/core/http'
import {
  paginationValidator,
  slugValidator,
  idValidator,
  createCategoryValidator,
  updateCategoryValidator,
} from '#validators/catalog'
import CategoriesService from './categories_service.js'
import CategoryTransformer from './category_transformer.js'

import { catalogListCacheKey, readPublicCatalog } from './public_catalog_cache.js'

export default class CategoriesController {
  private categories = new CategoriesService()
  async index({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(paginationValidator)
    return readPublicCatalog('categories', catalogListCacheKey(filters), async () => {
      const categories = await this.categories.list(filters)
      return serialize(CategoryTransformer.paginate(categories.all(), categories.getMeta()))
    })
  }
  async adminIndex({ request, serialize }: HttpContext) {
    const filters = await request.validateUsing(paginationValidator)
    const categories = await this.categories.list(filters, true)
    return serialize(CategoryTransformer.paginate(categories.all(), categories.getMeta()))
  }
  async show({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(slugValidator)
    return serialize({
      category: CategoryTransformer.transform(await this.categories.show(params.slug)),
    })
  }
  async store({ request, serialize, response }: HttpContext) {
    const input = await request.validateUsing(createCategoryValidator)
    const category = await this.categories.create(input)
    return response.created(await serialize({ category: CategoryTransformer.transform(category) }))
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(updateCategoryValidator)
    return serialize({
      category: CategoryTransformer.transform(await this.categories.update(params.id, input)),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.categories.remove(params.id)
    return response.noContent()
  }
}

import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/merchandising'
import { paginationValidator, idValidator, slugValidator } from '#validators/catalog'
import CollectionsService from './collections_service.js'
import CollectionTransformer from './collection_transformer.js'
import ProductTransformer from './product_transformer.js'
export default class CollectionsController {
  private collections = new CollectionsService()
  async index({ request, serialize }: HttpContext) {
    const input = await request.validateUsing(paginationValidator)
    const rows = await this.collections.list(input.page, input.perPage)
    return serialize(CollectionTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async adminIndex({ request, serialize }: HttpContext) {
    const input = await request.validateUsing(paginationValidator)
    const rows = await this.collections.list(input.page, input.perPage, true)
    return serialize(CollectionTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async show({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(slugValidator)
    const result = await this.collections.show(params.slug)
    return serialize({
      collection: CollectionTransformer.transform(result.collection),
      products: ProductTransformer.transform(result.products),
    })
  }
  async adminShow({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    const result = await this.collections.show(params.id, true)
    return serialize({
      collection: CollectionTransformer.transform(result.collection),
      products: ProductTransformer.transform(result.products),
    })
  }
  async store({ request, serialize, response }: HttpContext) {
    const input = await request.validateUsing(validators.collectionCreateValidator)
    return response.created(
      await serialize({
        collection: CollectionTransformer.transform(await this.collections.save(input)),
      })
    )
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.collectionUpdateValidator)
    return serialize({
      collection: CollectionTransformer.transform(await this.collections.save(input, params.id)),
    })
  }
  async replace({ request, serialize }: HttpContext) {
    const { params, productIds } = await request.validateUsing(
      validators.collectionProductsValidator
    )
    const result = await this.collections.replace(params.id, productIds)
    return serialize({
      collection: CollectionTransformer.transform(result.collection),
      products: ProductTransformer.transform(result.products),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.collections.save({ isActive: false }, params.id)
    return response.noContent()
  }
}

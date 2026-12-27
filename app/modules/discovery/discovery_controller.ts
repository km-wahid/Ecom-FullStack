import type { HttpContext } from '@adonisjs/core/http'
import { paginationValidator, slugValidator } from '#validators/catalog'
import * as validators from '#validators/discovery'
import ProductsService from '../catalog/products_service.js'
import ProductTransformer from '../catalog/product_transformer.js'
import DiscoveryService from './discovery_service.js'
export default class DiscoveryController {
  private discovery = new DiscoveryService()
  async arrivals({ request, serialize }: HttpContext) {
    const input = await request.validateUsing(paginationValidator)
    const rows = await new ProductsService().list({ ...input, sort: 'newest' })
    return serialize(ProductTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async bestSellers({ request, serialize }: HttpContext) {
    const input = await request.validateUsing(paginationValidator)
    const rows = await new ProductsService().list({ ...input, sort: 'best_selling' })
    return serialize(ProductTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async together({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(slugValidator)
    return serialize({
      products: ProductTransformer.transform(await this.discovery.frequentlyTogether(params.slug)),
    })
  }
  async relationships({ request }: HttpContext) {
    const { params } = await request.validateUsing(validators.relationshipIdValidator)
    return { data: { productIds: await this.discovery.relationships(params.id, params.kind) } }
  }
  async replace({ request }: HttpContext) {
    const { params, productIds } = await request.validateUsing(validators.relationshipsValidator)
    return {
      data: { productIds: await this.discovery.replace(params.id, params.kind, productIds) },
    }
  }
  async search({ request, serialize }: HttpContext) {
    const rows = await this.discovery.search(
      await request.validateUsing(validators.searchValidator)
    )
    return serialize(ProductTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async metrics({ request }: HttpContext) {
    const { days } = await request.validateUsing(validators.searchMetricsValidator)
    return { data: { metrics: await this.discovery.metrics(days) } }
  }
  async popular() {
    return { data: { searches: await this.discovery.popular() } }
  }
}

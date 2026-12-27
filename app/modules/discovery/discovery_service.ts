import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Product from '#models/product'
import ProductRelationship from '#models/product_relationship'
import AppException from '#exceptions/app_exception'
import ProductsService from '../catalog/products_service.js'
import { databaseDate } from '../../helpers/database_values.js'
export function retainedSearchTerm(input: string) {
  const term = input.trim().toLowerCase().replace(/\s+/g, ' ')
  return /^[\p{L}\p{N} .'-]{1,120}$/u.test(term) && !/[0-9]{7}/.test(term) ? term : null
}
export default class DiscoveryService {
  async relationships(id: number, kind: string) {
    if (!(await Product.query().where('id', id).whereNull('deleted_at').first()))
      throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    const links = await ProductRelationship.query()
      .where('product_id', id)
      .where('kind', kind)
      .orderBy('sort_order')
      .orderBy('id')
    return links.map((link) => link.relatedProductId)
  }
  async replace(id: number, kind: 'related' | 'frequently_bought_together', ids: number[]) {
    await db.transaction(async (trx) => {
      const product = await Product.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
      if (ids.includes(id))
        throw new AppException('SELF_RELATIONSHIP', 'A product cannot recommend itself', 422)
      const targets = ids.length
        ? await Product.query({ client: trx }).whereIn('id', ids).whereNull('deleted_at')
        : []
      if (targets.length !== ids.length || new Set(ids).size !== ids.length)
        throw new AppException(
          'INVALID_RELATED_PRODUCTS',
          'Product IDs must exist and be unique',
          422
        )
      await ProductRelationship.query({ client: trx })
        .where('product_id', id)
        .where('kind', kind)
        .delete()
      for (const [sortOrder, relatedProductId] of ids.entries())
        await ProductRelationship.create(
          { productId: id, relatedProductId, kind, sortOrder },
          { client: trx }
        )
    })
    return this.relationships(id, kind)
  }
  async frequentlyTogether(slug: string) {
    const product = await new ProductsService().publicQuery().where('slug', slug).first()
    if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    const ids = await this.relationships(product.id, 'frequently_bought_together')
    return new ProductsService().cardsByIds(ids)
  }
  async search(input: {
    q: string
    page?: number
    perPage?: number
    consent?: boolean
    eventId?: string
  }) {
    const results = await new ProductsService().list({
      q: input.q,
      page: input.page,
      perPage: input.perPage,
    })
    const term = retainedSearchTerm(input.q)
    if (input.consent && input.eventId && term) {
      await db
        .table('search_events')
        .insert({
          event_id: input.eventId,
          session_hash: null,
          normalized_term: term,
          result_count: Number(results.getMeta().total),
          occurred_at: databaseDate(new Date()),
        })
        .onConflict('event_id')
        .ignore()
      const stored = await db.from('search_events').where('event_id', input.eventId).firstOrFail()
      if (stored.normalized_term !== term)
        throw new AppException('EVENT_ID_CONFLICT', 'This event ID was used for a different search')
    }
    return results
  }
  async metrics(days = 30) {
    const since = databaseDate(DateTime.utc().minus({ days }).toJSDate())
    const counts = await db
      .from('search_events')
      .where('occurred_at', '>=', since)
      .count('* as total')
      .select(db.raw('COALESCE(SUM(CASE WHEN result_count=0 THEN 1 ELSE 0 END),0) AS no_results'))
      .first()
    const popular = await db
      .from('search_events')
      .where('occurred_at', '>=', since)
      .groupBy('normalized_term')
      .havingRaw('COUNT(*) >= 5')
      .select('normalized_term')
      .count('* as total')
      .select(db.raw('SUM(CASE WHEN result_count=0 THEN 1 ELSE 0 END) AS no_results'))
      .orderBy('total', 'desc')
      .orderBy('normalized_term')
      .limit(20)
    const total = Number(counts?.total ?? 0)
    const noResults = Number(counts?.no_results ?? 0)
    return {
      days,
      totalSearches: total,
      noResultsSearches: noResults,
      noResultsRate: total ? noResults / total : 0,
      popular: popular.map((row) => ({
        term: row.normalized_term,
        count: Number(row.total),
        noResultsCount: Number(row.no_results),
      })),
    }
  }
  async popular() {
    const rows = await db
      .from('search_events')
      .where('occurred_at', '>=', databaseDate(DateTime.utc().minus({ days: 30 }).toJSDate()))
      .where('result_count', '>', 0)
      .groupBy('normalized_term')
      .havingRaw('COUNT(*) >= 5')
      .select('normalized_term')
      .count('* as total')
      .orderBy('total', 'desc')
      .orderBy('normalized_term')
      .limit(10)
    return rows.map((row) => ({ term: row.normalized_term, count: Number(row.total) }))
  }
}

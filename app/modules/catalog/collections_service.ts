import db from '@adonisjs/lucid/services/db'
import Collection from '#models/collection'
import CollectionProduct from '#models/collection_product'
import Product from '#models/product'
import AppException from '#exceptions/app_exception'
import ProductsService from './products_service.js'
import type { Infer } from '@vinejs/vine/types'
import type { collectionCreateValidator } from '#validators/merchandising'
type Input = Infer<typeof collectionCreateValidator>
export default class CollectionsService {
  private query(admin = false) {
    return admin ? Collection.query() : Collection.publicQuery()
  }
  list(page = 1, perPage = 20, admin = false) {
    return this.query(admin).orderBy('id', 'desc').paginate(page, perPage)
  }
  async show(key: number | string, admin = false) {
    const collection = await this.query(admin)
      .where(typeof key === 'number' ? 'id' : 'slug', key)
      .first()
    if (!collection) throw new AppException('COLLECTION_NOT_FOUND', 'Collection not found', 404)
    const members = await CollectionProduct.query()
      .where('collection_id', collection.id)
      .orderBy('sort_order')
      .orderBy('id')
    const ids = members.map((row) => row.productId)
    const query = admin
      ? Product.query().whereNull('deleted_at')
      : new ProductsService().publicQuery()
    const products = ids.length
      ? await query
          .whereIn('products.id', ids)
          .preload('images', (rows) => rows.orderBy('sort_order').orderBy('id'))
          .preload('attributeValues', (values) =>
            values
              .preload('attribute')
              .preload('attributeValue')
              .orderBy('attribute_id')
              .orderBy('attribute_value_id')
          )
          .preload('category')
          .preload('brand')
          .preload('variants', (rows) => {
            rows
              .whereNull('deleted_at')
              .preload('attributeValues', (values) =>
                values.preload('attribute').preload('attributeValue').orderBy('attribute_id')
              )
            if (!admin) rows.where('is_active', true)
          })
          .exec()
      : []
    return { collection, products: products.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) }
  }
  async save(input: Partial<Input>, id?: number) {
    return db.transaction(async (trx) => {
      const collection = id
        ? await Collection.query({ client: trx }).where('id', id).forUpdate().first()
        : new Collection()
      if (!collection) throw new AppException('COLLECTION_NOT_FOUND', 'Collection not found', 404)
      collection.useTransaction(trx)
      const { startsAt, endsAt, ...data } = input
      collection.merge({
        ...data,
        ...(startsAt !== undefined ? { startsAt: startsAt?.toUTC() ?? null } : {}),
        ...(endsAt !== undefined ? { endsAt: endsAt?.toUTC() ?? null } : {}),
      })
      if (collection.startsAt && collection.endsAt && collection.endsAt <= collection.startsAt)
        throw new AppException(
          'INVALID_COLLECTION_WINDOW',
          'Collection end must follow its start',
          422
        )
      await collection.save()
      await collection.refresh()
      return collection
    })
  }
  async replace(id: number, ids: number[]) {
    await db.transaction(async (trx) => {
      const collection = await Collection.query({ client: trx }).where('id', id).forUpdate().first()
      if (!collection) throw new AppException('COLLECTION_NOT_FOUND', 'Collection not found', 404)
      const products = ids.length
        ? await Product.query({ client: trx }).whereIn('id', ids).whereNull('deleted_at')
        : []
      if (products.length !== ids.length || new Set(ids).size !== ids.length)
        throw new AppException(
          'INVALID_COLLECTION_PRODUCTS',
          'Product IDs must exist and be unique',
          422
        )
      await CollectionProduct.query({ client: trx }).where('collection_id', id).delete()
      for (const [sortOrder, productId] of ids.entries())
        await CollectionProduct.create({ collectionId: id, productId, sortOrder }, { client: trx })
    })
    return this.show(id, true)
  }
}

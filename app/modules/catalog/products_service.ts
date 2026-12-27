import Collection from '#models/collection'
import AttributeValue from '#models/attribute_value'
import ProductRelationship from '#models/product_relationship'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import { DateTime } from 'luxon'
import Product from '#models/product'
import ProductVariant from '#models/product_variant'
import VariantAttributeValue from '#models/variant_attribute_value'
import Category from '#models/category'
import Brand from '#models/brand'
import TaxClass from '#models/tax_class'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import AppException from '#exceptions/app_exception'
import type {
  NewProduct,
  ProductChanges,
  NewVariant,
  VariantChanges,
  ProductFilters,
  AdminProductFilters,
} from '#validators/catalog'
import { checkVariant, moneyValue } from './catalog_rules.js'
import { databaseDate } from '../../helpers/database_values.js'

// Shared expression for price filtering/sorting, matching checkout's [start, end) sale window.
const effectivePrice =
  'CASE WHEN sale_price IS NOT NULL AND sale_starts_at <= ? AND sale_ends_at > ? THEN sale_price ELSE price END'
const activeVariant = (query: ModelQueryBuilderContract<typeof ProductVariant>) =>
  query
    .where('is_active', true)
    .whereNull('deleted_at')
    .preload('attributeValues', (values) =>
      values.preload('attribute').preload('attributeValue').orderBy('attribute_id')
    )

export default class ProductsService {
  async list(filters: ProductFilters) {
    if (filters.minPrice) moneyValue(filters.minPrice)
    if (filters.maxPrice) moneyValue(filters.maxPrice)
    if (
      filters.minPrice &&
      filters.maxPrice &&
      BigInt(filters.minPrice) > BigInt(filters.maxPrice)
    ) {
      throw new AppException(
        'INVALID_PRICE_RANGE',
        'Minimum price cannot exceed maximum price',
        422
      )
    }
    const query = this.publicQuery().select(
      'products.id',
      'products.name',
      'products.slug',
      'products.summary',
      'products.published_at',
      'products.seo_title',
      'products.seo_description',
      'products.category_id',
      'products.brand_id'
    )
    const now = databaseDate(new Date())
    const attributeGroups = new Map<number, number[]>()
    if (filters.attributeValueIds?.length) {
      const values = await AttributeValue.query().whereIn('id', filters.attributeValueIds)
      if (values.length !== filters.attributeValueIds.length) query.whereRaw('1 = 0')
      for (const value of values)
        attributeGroups.set(value.attributeId, [
          ...(attributeGroups.get(value.attributeId) ?? []),
          value.id,
        ])
    }
    if (filters.minRating)
      query.whereHas('reviews', (reviews) =>
        reviews
          .where('status', 'approved')
          .groupBy('product_id')
          .havingRaw('AVG(rating) >= ?', [filters.minRating!])
      )
    if (filters.category)
      query.whereHas('category', (category) => category.where('slug', filters.category!))
    if (filters.collection)
      query.whereIn(
        'products.id',
        db
          .from('collection_products')
          .select('product_id')
          .whereIn(
            'collection_id',
            Collection.publicQuery().select('id').where('slug', filters.collection)
          )
      )
    if (filters.brand) query.whereHas('brand', (brand) => brand.where('slug', filters.brand!))
    if (filters.q) {
      const term = `%${filters.q.replace(/[\\%_]/g, '\\$&')}%`
      query.where((search) => {
        search
          .whereRaw("lower(products.name) like lower(?) escape '\\'", [term])
          .orWhereRaw("lower(products.keywords) like lower(?) escape '\\'", [term])
          .orWhereHas('variants', (variants) => {
            variants
              .where('is_active', true)
              .whereNull('deleted_at')
              .whereRaw("lower(sku) like lower(?) escape '\\'", [term])
          })
      })
    }
    if (
      filters.minPrice ||
      filters.maxPrice ||
      filters.inStock ||
      filters.onSale ||
      attributeGroups.size
    ) {
      query.whereHas('variants', (variant) => {
        variant.where('is_active', true).whereNull('deleted_at')
        if (filters.minPrice)
          variant.whereRaw(`(${effectivePrice}) >= ?`, [now, now, Number(filters.minPrice)])
        if (filters.maxPrice)
          variant.whereRaw(`(${effectivePrice}) <= ?`, [now, now, Number(filters.maxPrice)])
        if (filters.inStock) variant.whereRaw('stock_qty - reserved_qty >= min_purchase_qty')
        if (filters.onSale)
          variant
            .whereNotNull('sale_price')
            .where('sale_starts_at', '<=', now)
            .where('sale_ends_at', '>', now)
        for (const [attributeId, ids] of attributeGroups)
          variant.whereHas('attributeValues', (assignments) =>
            assignments.where('attribute_id', attributeId).whereIn('attribute_value_id', ids)
          )
      })
    }
    if (filters.sort === 'price_asc' || filters.sort === 'price_desc') {
      query
        .select(
          db.raw(
            `(SELECT MIN(${effectivePrice}) FROM product_variants WHERE product_variants.product_id = products.id AND is_active = ? AND deleted_at IS NULL) AS catalog_price`,
            [now, now, true]
          )
        )
        .orderBy('catalog_price', filters.sort === 'price_asc' ? 'asc' : 'desc')
    } else if (filters.sort === 'best_selling') {
      query.whereHas('orderItems', (items) =>
        items.whereHas('order', (order) => order.where('status', 'delivered'))
      )
      query
        .select(
          db.raw(
            '(SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi INNER JOIN orders o ON o.id=oi.order_id WHERE oi.product_id=products.id AND o.status=?) AS sold_quantity',
            ['delivered']
          )
        )
        .orderBy('sold_quantity', 'desc')
    } else if (filters.sort === 'rating_desc') {
      query
        .select(
          db.raw(
            '(SELECT COALESCE(AVG(rating),0) FROM reviews WHERE reviews.product_id=products.id AND reviews.status=?) AS average_rating',
            ['approved']
          )
        )
        .orderBy('average_rating', 'desc')
    } else if (filters.sort === 'name') query.orderBy('name')
    else query.orderBy('published_at', filters.sort === 'oldest' ? 'asc' : 'desc')
    return query
      .orderBy('id')
      .preload('images', (images) => images.orderBy('sort_order').orderBy('id'))
      .preload('attributeValues', (values) =>
        values
          .preload('attribute')
          .preload('attributeValue')
          .orderBy('attribute_id')
          .orderBy('attribute_value_id')
      )
      .preload('category')
      .preload('brand')
      .preload('variants', activeVariant)
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }

  adminList(filters: AdminProductFilters) {
    const query = Product.query().whereNull('deleted_at')
    if (filters.status) query.where('status', filters.status)
    if (filters.q) query.where('name', 'like', `%${filters.q}%`)
    return query
      .orderBy('id', 'desc')
      .preload('images', (images) => images.orderBy('sort_order').orderBy('id'))
      .preload('attributeValues', (values) =>
        values
          .preload('attribute')
          .preload('attributeValue')
          .orderBy('attribute_id')
          .orderBy('attribute_value_id')
      )
      .preload('category')
      .preload('brand')
      .preload('variants', (variants) =>
        variants
          .whereNull('deleted_at')
          .orderBy('id')
          .preload('attributeValues', (values) =>
            values.preload('attribute').preload('attributeValue').orderBy('attribute_id')
          )
      )
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }

  publicQuery() {
    return Product.query()
      .whereNull('products.deleted_at')
      .where('status', 'published')
      .where('published_at', '<=', DateTime.utc().toSQL()!)
      .whereHas('category', (category) =>
        category.whereNull('deleted_at').where('is_visible', true)
      )
      .where((brand) =>
        brand.whereNull('brand_id').orWhereHas('brand', (row) => row.where('is_active', true))
      )
      .whereHas('variants', (variants) => variants.where('is_active', true).whereNull('deleted_at'))
  }

  async show(slug: string) {
    const product = await this.publicQuery()
      .where('slug', slug)
      .preload('images', (images) => images.orderBy('sort_order').orderBy('id'))
      .preload('attributeValues', (values) =>
        values
          .preload('attribute')
          .preload('attributeValue')
          .orderBy('attribute_id')
          .orderBy('attribute_value_id')
      )
      .preload('category')
      .preload('brand')
      .preload('variants', activeVariant)
      .first()
    if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    return product
  }

  async cardsByIds(ids: number[]) {
    if (!ids.length) return []
    const rows = await this.publicQuery()
      .whereIn('products.id', ids)
      .preload('category')
      .preload('brand')
      .preload('images', (images) => images.orderBy('sort_order').orderBy('id'))
      .preload('attributeValues', (values) =>
        values
          .preload('attribute')
          .preload('attributeValue')
          .orderBy('attribute_id')
          .orderBy('attribute_value_id')
      )
      .preload('variants', activeVariant)
    return rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
  }

  async recommendations(slug: string, limit = 8) {
    const source = await this.show(slug)
    const links = await ProductRelationship.query()
      .where('product_id', source.id)
      .where('kind', 'related')
      .orderBy('sort_order')
      .orderBy('id')
      .limit(20)
    const curated = await this.cardsByIds(links.map((link) => link.relatedProductId))
    if (curated.length >= limit) return curated.slice(0, limit)
    const fallback = await this.publicQuery()
      .where('products.category_id', source.categoryId)
      .whereNot('products.id', source.id)
      .whereNotIn(
        'products.id',
        curated.map((product) => product.id)
      )
      .orderBy('published_at', 'desc')
      .orderBy('products.id')
      .limit(limit - curated.length)
      .preload('category')
      .preload('brand')
      .preload('images', (images) => images.orderBy('sort_order').orderBy('id'))
      .preload('attributeValues', (values) =>
        values
          .preload('attribute')
          .preload('attributeValue')
          .orderBy('attribute_id')
          .orderBy('attribute_value_id')
      )
      .preload('variants', activeVariant)
    return [...curated, ...fallback]
  }

  async adminShow(id: number) {
    const product = await Product.query()
      .where('id', id)
      .whereNull('deleted_at')
      .preload('images', (images) => images.orderBy('sort_order').orderBy('id'))
      .preload('attributeValues', (values) =>
        values
          .preload('attribute')
          .preload('attributeValue')
          .orderBy('attribute_id')
          .orderBy('attribute_value_id')
      )
      .preload('category')
      .preload('brand')
      .preload('variants', (variants) =>
        variants
          .whereNull('deleted_at')
          .orderBy('id')
          .preload('attributeValues', (values) =>
            values.preload('attribute').preload('attributeValue').orderBy('attribute_id')
          )
      )
      .first()
    if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    return product
  }

  private async references(
    input: { categoryId?: number; brandId?: number | null; taxClassId?: number | null },
    trx: TransactionClientContract
  ) {
    if (input.categoryId !== undefined) {
      const category = await Category.query({ client: trx })
        .where('id', input.categoryId)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!category) throw new AppException('CATEGORY_NOT_FOUND', 'Category not found', 404)
    }
    if (input.brandId) {
      const brand = await Brand.find(input.brandId, { client: trx })
      if (!brand) throw new AppException('BRAND_NOT_FOUND', 'Brand not found', 404)
    }
    if (input.taxClassId && !(await TaxClass.find(input.taxClassId, { client: trx }))) {
      throw new AppException('TAX_CLASS_NOT_FOUND', 'Tax class not found', 404)
    }
  }

  private variantData(input: NewVariant | VariantChanges) {
    const { saleStartsAt, saleEndsAt, ...data } = input
    return {
      ...data,
      ...(saleStartsAt !== undefined
        ? { saleStartsAt: saleStartsAt === null ? null : saleStartsAt.toUTC() }
        : {}),
      ...(saleEndsAt !== undefined
        ? { saleEndsAt: saleEndsAt === null ? null : saleEndsAt.toUTC() }
        : {}),
      ...(input.salePrice === null ? { saleStartsAt: null, saleEndsAt: null } : {}),
    }
  }

  async create(input: NewProduct) {
    const id = await db.transaction(async (trx) => {
      const { variants, ...data } = input
      await this.references(data, trx)
      const product = await Product.create({ ...data, status: 'draft' }, { client: trx })
      for (const inputVariant of variants) {
        const variant = new ProductVariant()
        variant.useTransaction(trx)
        variant.merge({
          ...this.variantData(inputVariant),
          productId: product.id,
          minPurchaseQty: inputVariant.minPurchaseQty ?? 1,
        })
        checkVariant(variant)
        await variant.save()
      }
      return product.id
    })
    return this.adminShow(id)
  }

  async update(id: number, input: ProductChanges) {
    await db.transaction(async (trx) => {
      await this.references(input, trx)
      const product = await Product.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
      product.merge(input)
      if (product.status === 'published') {
        const live = await ProductVariant.query({ client: trx })
          .where('product_id', id)
          .where('is_active', true)
          .whereNull('deleted_at')
          .first()
        if (!live)
          throw new AppException('NO_ACTIVE_VARIANT', 'A published product needs an active variant')
        product.publishedAt ??= DateTime.utc()
      }
      await product.save()
    })
    return this.adminShow(id)
  }

  async remove(id: number) {
    await db.transaction(async (trx) => {
      const product = await Product.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
      product.status = 'archived'
      product.deletedAt = DateTime.utc()
      await product.save()
    })
  }

  async createVariant(productId: number, input: NewVariant) {
    return db.transaction(async (trx) => {
      const product = await Product.query({ client: trx })
        .where('id', productId)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
      const existing = await ProductVariant.query({ client: trx })
        .where('product_id', productId)
        .whereNull('deleted_at')
        .count('* as total')
        .first()
      if (Number(existing?.$extras.total) >= 100)
        throw new AppException('VARIANT_LIMIT', 'A product supports at most 100 live variants', 422)
      const variant = new ProductVariant()
      variant.useTransaction(trx)
      variant.merge({
        ...this.variantData(input),
        productId,
        minPurchaseQty: input.minPurchaseQty ?? 1,
      })
      checkVariant(variant)
      await variant.save()
      await variant.refresh()
      await variant.load('attributeValues', (values) =>
        values.preload('attribute').preload('attributeValue').orderBy('attribute_id')
      )
      return variant
    })
  }

  async updateVariant(productId: number, id: number, input: VariantChanges, remove = false) {
    return db.transaction(async (trx) => {
      const product = await Product.query({ client: trx })
        .where('id', productId)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
      const variant = await ProductVariant.query({ client: trx })
        .where('product_id', productId)
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!variant) throw new AppException('VARIANT_NOT_FOUND', 'Variant not found', 404)
      if (
        input.optionSignature !== undefined &&
        input.optionSignature !== variant.optionSignature &&
        (await VariantAttributeValue.query({ client: trx }).where('variant_id', id).first())
      )
        throw new AppException(
          'VARIANT_OPTIONS_MANAGED',
          'Use the variant attributes endpoint to change assigned options',
          422
        )
      variant.merge(this.variantData(input))
      if (remove) {
        variant.isActive = false
        variant.deletedAt = DateTime.utc()
      }
      if (!variant.isActive) {
        if (variant.reservedQty > 0)
          throw new AppException(
            'STOCK_RESERVED',
            'Resolve stock reservations before disabling this variant'
          )
        const another = await ProductVariant.query({ client: trx })
          .where('product_id', productId)
          .whereNot('id', id)
          .whereNull('deleted_at')
          .where('is_active', true)
          .first()
        if (!another && product.status === 'published')
          throw new AppException(
            'LAST_ACTIVE_VARIANT',
            'Keep an active variant, or archive the product first'
          )
      }
      checkVariant(variant)
      await variant.save()
      await variant.load('attributeValues', (values) =>
        values.preload('attribute').preload('attributeValue').orderBy('attribute_id')
      )
      return variant
    })
  }
}

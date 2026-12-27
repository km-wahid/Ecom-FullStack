import Category from '#models/category'
import Product from '#models/product'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import AppException from '#exceptions/app_exception'
import type { NewCategory, CategoryChanges, Pagination } from '#validators/catalog'

import { invalidatePublicCatalog } from './public_catalog_cache.js'

export default class CategoriesService {
  list(filters: Pagination, admin = false) {
    const query = Category.query().whereNull('deleted_at')
    if (!admin) query.where('is_visible', true)
    return query
      .orderBy('sort_order')
      .orderBy('id')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }

  async show(slug: string) {
    const category = await Category.query()
      .where('slug', slug)
      .where('is_visible', true)
      .whereNull('deleted_at')
      .first()
    if (!category) throw new AppException('CATEGORY_NOT_FOUND', 'Category not found', 404)
    return category
  }

  async create(input: NewCategory) {
    const result = await db.transaction(async (trx) => {
      if (input.parentId) {
        const parent = await Category.query({ client: trx })
          .where('id', input.parentId)
          .whereNull('deleted_at')
          .forUpdate()
          .first()
        if (!parent) throw new AppException('CATEGORY_NOT_FOUND', 'Parent category not found', 404)
      }
      const category = await Category.create(input, { client: trx })
      return category.refresh()
    })
    await invalidatePublicCatalog('categories')
    return result
  }

  async update(id: number, input: CategoryChanges) {
    const result = await db.transaction(async (trx) => {
      // Serialize tree edits so two concurrent moves cannot introduce a cycle.
      const categories = await Category.query({ client: trx })
        .whereNull('deleted_at')
        .orderBy('id')
        .forUpdate()
      const category = categories.find((row) => row.id === id)
      if (!category) throw new AppException('CATEGORY_NOT_FOUND', 'Category not found', 404)
      if (input.parentId !== undefined && input.parentId !== null) {
        const parents = new Map(categories.map((row) => [row.id, row.parentId]))
        let parent: number | null = input.parentId
        const visited = new Set<number>([id])
        while (parent !== null) {
          if (visited.has(parent))
            throw new AppException('CATEGORY_CYCLE', 'A category cannot descend from itself', 422)
          if (!parents.has(parent))
            throw new AppException('CATEGORY_NOT_FOUND', 'Parent category not found', 404)
          visited.add(parent)
          parent = parents.get(parent)!
        }
      }
      return category.merge(input).save()
    })
    await invalidatePublicCatalog('categories')
    return result
  }

  async remove(id: number) {
    await db.transaction(async (trx) => {
      const category = await Category.query({ client: trx })
        .where('id', id)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!category) throw new AppException('CATEGORY_NOT_FOUND', 'Category not found', 404)
      const child = await Category.query({ client: trx })
        .where('parent_id', id)
        .whereNull('deleted_at')
        .first()
      const product = await Product.query({ client: trx })
        .where('category_id', id)
        .whereNull('deleted_at')
        .first()
      if (child || product)
        throw new AppException(
          'CATEGORY_IN_USE',
          'Move child categories and products before deleting this category'
        )
      category.deletedAt = DateTime.utc()
      category.isVisible = false
      await category.save()
    })
    await invalidatePublicCatalog('categories')
  }
}

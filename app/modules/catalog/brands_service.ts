import Brand from '#models/brand'
import AppException from '#exceptions/app_exception'
import type { NewBrand, BrandChanges, Pagination } from '#validators/catalog'

import { invalidatePublicCatalog } from './public_catalog_cache.js'

export default class BrandsService {
  list(filters: Pagination, admin = false) {
    const query = Brand.query()
    if (!admin) query.where('is_active', true)
    return query
      .orderBy('name')
      .orderBy('id')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  async create(input: NewBrand) {
    const brand = await Brand.create(input)
    await invalidatePublicCatalog('brands')
    return brand.refresh()
  }
  async update(id: number, input: BrandChanges) {
    const brand = await Brand.find(id)
    if (!brand) throw new AppException('BRAND_NOT_FOUND', 'Brand not found', 404)
    await brand.merge(input).save()
    await invalidatePublicCatalog('brands')
    return brand
  }
  async remove(id: number) {
    await this.update(id, { isActive: false })
  }
}

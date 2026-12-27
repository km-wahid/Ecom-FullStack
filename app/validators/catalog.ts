import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'

const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const text = (length: number) => vine.string().trim().minLength(1).maxLength(length)
const slug = (length = 220) =>
  text(length)
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const money = () => vine.string().regex(/^(?:0|[1-9]\d{0,15})$/)
const quantity = () => vine.number().withoutDecimals().min(1).max(2147483647)
const pageFields = () => ({
  page: vine.number().withoutDecimals().min(1).max(100000).optional(),
  perPage: vine.number().withoutDecimals().min(1).max(100).optional(),
})
const categoryFields = () => ({
  name: text(150),
  slug: slug(180),
  parentId: id().nullable().optional(),
  description: text(10000).nullable().optional(),
  isVisible: vine.boolean().optional(),
  sortOrder: vine.number().withoutDecimals().min(0).max(2147483647).optional(),
  seoTitle: text(180).nullable().optional(),
  seoDescription: text(320).nullable().optional(),
})
const productFields = () => ({
  name: text(200),
  slug: slug(),
  categoryId: id(),
  brandId: id().nullable().optional(),
  taxClassId: id().nullable().optional(),
  summary: text(2000).nullable().optional(),
  description: text(50000).nullable().optional(),
  keywords: text(2000).optional(),
  seoTitle: text(180).nullable().optional(),
  seoDescription: text(320).nullable().optional(),
})
const variantFields = () => ({
  sku: text(100)
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9._-]*$/),
  optionSignature: text(512).optional(),
  price: money(),
  salePrice: money().nullable().optional(),
  saleStartsAt: vine
    .date({ formats: ['iso8601'] })
    .nullable()
    .optional()
    .meta({ type: ['string', 'null'], format: 'date-time' }),
  saleEndsAt: vine
    .date({ formats: ['iso8601'] })
    .nullable()
    .optional()
    .meta({ type: ['string', 'null'], format: 'date-time' }),
  compareAtPrice: money().nullable().optional(),
  costPrice: money().nullable().optional(),
  minPurchaseQty: quantity().optional(),
  maxPurchaseQty: quantity().nullable().optional(),
  lowStockThreshold: vine.number().withoutDecimals().min(0).max(2147483647).optional(),
  isActive: vine.boolean().optional(),
})

export const idValidator = vine.create({ params: vine.object({ id: id() }) })
export const slugValidator = vine.create({ params: vine.object({ slug: slug() }) })
export const paginationValidator = vine.create(pageFields())
export const createCategoryValidator = vine.create(categoryFields())
export const updateCategoryValidator = vine.create({
  ...vine.object(categoryFields()).partial().getProperties(),
  params: vine.object({ id: id() }),
})
export const createBrandValidator = vine.create({
  name: text(120),
  slug: slug(150),
  isActive: vine.boolean().optional(),
})
export const updateBrandValidator = vine.create({
  params: vine.object({ id: id() }),
  name: text(120).optional(),
  slug: slug(150).optional(),
  isActive: vine.boolean().optional(),
})
export const createProductValidator = vine.create({
  ...productFields(),
  variants: vine.array(vine.object(variantFields())).minLength(1).maxLength(100),
})
export const updateProductValidator = vine.create({
  ...vine.object(productFields()).partial().getProperties(),
  params: vine.object({ id: id() }),
  status: vine.enum(['draft', 'published', 'unpublished', 'archived']).optional(),
})
export const createVariantValidator = vine.create({
  ...variantFields(),
  params: vine.object({ id: id() }),
})
export const updateVariantValidator = vine.create({
  ...vine.object(variantFields()).partial().getProperties(),
  params: vine.object({ id: id(), variantId: id() }),
})
export const variantIdValidator = vine.create({
  params: vine.object({ id: id(), variantId: id() }),
})
export const productListValidator = vine.create({
  ...pageFields(),
  q: text(120).optional(),
  category: slug(180).optional(),
  collection: slug(180).optional(),
  brand: slug(150).optional(),
  minPrice: money().optional(),
  maxPrice: money().optional(),
  inStock: vine.boolean().optional(),
  onSale: vine.boolean().optional(),
  minRating: vine.number().min(1).max(5).optional(),
  attributeValueIds: vine
    .array(id())
    .parse((value) => (typeof value === 'string' ? [value] : value))
    .maxLength(20)
    .distinct()
    .optional(),
  sort: vine
    .enum(['newest', 'oldest', 'name', 'price_asc', 'price_desc', 'best_selling', 'rating_desc'])
    .optional(),
})
export const adminProductListValidator = vine.create({
  ...pageFields(),
  q: text(120).optional(),
  status: vine.enum(['draft', 'published', 'unpublished', 'archived']).optional(),
})

export type NewCategory = Infer<typeof createCategoryValidator>
export type CategoryChanges = Omit<Infer<typeof updateCategoryValidator>, 'params'>
export type NewBrand = Infer<typeof createBrandValidator>
export type BrandChanges = Omit<Infer<typeof updateBrandValidator>, 'params'>
export type NewProduct = Infer<typeof createProductValidator>
export type ProductChanges = Omit<Infer<typeof updateProductValidator>, 'params'>
export type NewVariant = Omit<Infer<typeof createVariantValidator>, 'params'>
export type VariantChanges = Omit<Infer<typeof updateVariantValidator>, 'params'>
export type ProductFilters = Infer<typeof productListValidator>
export type AdminProductFilters = Infer<typeof adminProductListValidator>
export type Pagination = Infer<typeof paginationValidator>

export const recommendationValidator = vine.create({
  params: vine.object({ slug: slug() }),
  limit: id().max(20).optional(),
})

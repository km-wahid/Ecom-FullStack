export type Category = {
  id: string
  slug: string
  name: string
  description: string
  image: string
}
export type ProductVariant = {
  id: string
  label: string
  color: string
  price: number
  compareAtPrice?: number
  stock: number
  purchaseLimit: number
  minQuantity?: number
}
export type Product = {
  id: string
  slug: string
  name: string
  category: string
  subtitle: string
  description: string
  images: string[]
  variants: ProductVariant[]
  imageAlts?: string[]
  imageVariantIds?: (string | null)[]
  requiresSelection: boolean
  isNew: boolean
  curated: boolean
  publishedAt: string
  details: string[]
}
export type Collection = {
  slug: string
  name: string
  description: string
  productIds: string[]
}
export type CatalogQuery = {
  q?: string
  category?: string
  min?: number
  max?: number
  available?: boolean
  sort?:
    | 'curated'
    | 'newest'
    | 'price-asc'
    | 'price-desc'
    | 'oldest'
    | 'name'
    | 'best_selling'
    | 'rating_desc'
  brand?: string
  onSale?: boolean
  minRating?: number
  attributeValueIds?: string[]
  collection?: string
  page?: number
}
export type CatalogResult = {
  products: Product[]
  total: number
  page: number
  pages: number
  pageSize: number
  query: CatalogQuery
}
export type CartLine = {
  productId: string
  variantId: string
  quantity: number
}

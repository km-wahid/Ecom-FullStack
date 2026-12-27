import type * as Wire from '../../lib/api/contracts.ts'
import type { Category, Product } from './catalog.types.ts'
export function displaySku(sku: string) {
  return sku.replace(/^demo-/i, '')
}

export function money(value: string): number {
  if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw new Error('Invalid money amount.')
  return Number(value)
}
export function mapCategory(value: Wire.Category): Category {
  return {
    id: String(value.id),
    slug: value.slug,
    name: value.name,
    description: value.description ?? '',
    image: '',
  }
}
export function mapProduct(value: Wire.Product | Wire.ProductDetail): Product {
  const images = [...value.images].sort((a, b) => a.sortOrder - b.sortOrder)
  return {
    id: String(value.id),
    slug: value.slug,
    name: value.name,
    category: value.category.slug,
    subtitle: value.summary ?? '',
    description: ('description' in value ? value.description : value.summary) ?? '',
    images: images.map((image) => `/api/v1/products/${value.id}/images/${image.id}/content`),
    imageAlts: images.map((image) => image.altText),
    imageVariantIds: images.map((image) =>
      image.variantId === null ? null : String(image.variantId)
    ),
    variants: value.variants.map((variant) => ({
      id: String(variant.id),
      label: variant.attributes.map((a) => a.value).join(' / ') || displaySku(variant.sku),
      color: 'transparent',
      price: money(variant.currentPrice),
      compareAtPrice: Math.max(
        money(variant.price),
        variant.compareAtPrice == null ? 0 : money(variant.compareAtPrice)
      ),
      stock: variant.inStock ? variant.availableQty : 0,
      minQuantity: variant.minPurchaseQty,
      purchaseLimit: Math.min(variant.availableQty, variant.maxPurchaseQty ?? variant.availableQty),
    })),
    requiresSelection: value.variants.length > 1,
    isNew: false,
    curated: false,
    publishedAt: value.publishedAt ?? '',
    details: [],
  }
}

import type { ReactNode } from 'react'

type RouteProps = {
  params: Record<string, string>
  searchParams: Record<string, string | string[]>
}

type Page = {
  default?: () => ReactNode
  loadPage?: (props: RouteProps) => Promise<ReactNode>
  metadata?: { title?: string; description?: string }
}

export const routes: Record<string, () => Promise<Page>> = {
  '/': () => import('@/app/(storefront)/page'),
  '/account': () => import('@/app/(storefront)/account/page'),
  '/account/orders': () => import('@/features/orders/order-history'),
  '/track-order': () => import('@/features/orders/track-order'),
  '/admin/orders': () => import('@/features/admin/orders'),
  '/admin/orders/:id': () => import('@/features/admin/order-detail'),
  '/orders/:publicId': () => import('@/features/orders/order-detail'),
  '/account/addresses': () => import('@/app/(storefront)/account/addresses/page'),
  '/account/reviews': () => import('@/app/(storefront)/account/reviews/page'),
  '/account/support': () => import('@/app/(storefront)/account/support/page'),
  '/admin': () => import('@/app/admin/page'),
  '/admin/attributes': () => import('@/app/admin/attributes/page'),
  '/admin/brands': () => import('@/app/admin/brands/page'),
  '/admin/categories': () => import('@/app/admin/categories/page'),
  '/admin/homepage': () => import('@/features/admin/hero-slides'),
  '/admin/inventory': () => import('@/app/admin/inventory/page'),
  '/admin/login': () => import('@/app/admin/login/page'),
  '/admin/products': () => import('@/app/admin/products/page'),
  '/admin/products/new': () => import('@/app/admin/products/new/page'),
  '/admin/roles': () => import('@/app/admin/roles/page'),
  '/admin/staff': () => import('@/app/admin/staff/page'),
  '/cart': () => import('@/app/(storefront)/cart/page'),
  '/checkout': () => import('@/app/(storefront)/checkout/page'),
  '/collections': () => import('@/app/(storefront)/collections/page'),
  '/login': () => import('@/app/(storefront)/login/page'),
  '/search': () => import('@/app/(storefront)/search/page'),
  '/shop': () => import('@/app/(storefront)/shop/page'),
  '/signup': () => import('@/app/(storefront)/signup/page'),
  '/support': () => import('@/app/(storefront)/support/page'),
  '/wishlist': () => import('@/app/(storefront)/wishlist/page'),
  '/admin/products/:id': () => import('@/app/admin/products/[id]/page'),
  '/categories/:slug': () => import('@/app/(storefront)/categories/[slug]/page'),
  '/collections/:slug': () => import('@/app/(storefront)/collections/[slug]/page'),
  '/information/:slug': () => import('@/app/(storefront)/information/[slug]/page'),
  '/products/:slug': () => import('@/app/(storefront)/products/[slug]/page'),
  '/support/:publicId': () => import('@/app/(storefront)/support/[publicId]/page'),
}

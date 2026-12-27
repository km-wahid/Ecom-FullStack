import Link from '@/components/ui/link'
import { formatMoney, poishaToDecimal } from '@/lib/format/money'
import { AnalyticsView } from '@/lib/analytics/provider'

import {
  getCategories,
  getBrands,
  getAttributes,
  getProducts,
} from '@/features/catalog/catalog.queries'
import type { CatalogQuery } from '@/features/catalog/catalog.types'
import { ProductCard } from './product-card'
import { CatalogControls, MobileFilters } from './catalog-controls'
import { Icon } from '../ui/icon'
import { FilterForm } from './filter-form'
import styles from './catalog.module.css'

export async function loadCatalogListing({
  query,
  title,
  description,
  basePath = '/shop',
  fixedCategory,
}: {
  query: CatalogQuery
  title: string
  description: string
  basePath?: string
  fixedCategory?: string
}) {
  const [result, categories, brands, attributes] = await Promise.all([
    getProducts(query),
    getCategories(),
    getBrands(),
    getAttributes(),
  ])
  const alternatives =
    basePath === '/search' && query.q && !result.products.length
      ? await getProducts()
          .then((response) => response.products.slice(0, 6))
          .catch(() => [])
      : []
  const filters = { categories, brands, attributes }
  const activeFilters = [
    query.category && !fixedCategory
      ? categories.find((category) => category.slug === query.category)?.name
      : undefined,
    query.min !== undefined ? `From ${formatMoney(query.min)}` : undefined,
    query.max !== undefined ? `Up to ${formatMoney(query.max)}` : undefined,
    query.available ? 'In stock' : undefined,
    query.brand ? (brands.find((b) => b.slug === query.brand)?.name ?? 'Brand') : undefined,
    query.onSale ? 'On sale' : undefined,
    query.minRating ? `${query.minRating}+ stars` : undefined,
    ...(query.attributeValueIds ?? []).map(
      (id) =>
        attributes.flatMap((a) => a.values).find((v) => String(v.id) === id)?.value ?? 'Option'
    ),
  ].filter(Boolean)
  const clearPath = `${basePath}${query.q ? `?q=${encodeURIComponent(query.q)}` : ''}`
  function pageHref(page: number) {
    const params = new URLSearchParams()
    if (query.q) params.set('q', query.q)
    if (query.category && !fixedCategory) params.set('category', query.category)
    if (query.collection) params.set('collection', query.collection)
    if (query.min !== undefined) params.set('min', poishaToDecimal(query.min))
    if (query.max !== undefined) params.set('max', poishaToDecimal(query.max))
    if (query.available) params.set('available', 'true')
    if (query.sort) params.set('sort', query.sort)
    if (query.brand) params.set('brand', query.brand)
    if (query.onSale) params.set('onSale', 'true')
    if (query.minRating) params.set('minRating', String(query.minRating))
    query.attributeValueIds?.forEach((id) => params.append('attributeValueIds', id))
    params.set('page', String(page))
    return `${basePath}?${params.toString()}`
  }
  return (
    <div className="container">
      <AnalyticsView
        key={JSON.stringify(query)}
        event={{
          name: 'view_item_list',
          items: result.products.map((p) => ({
            id: p.id,
            name: p.name,
            pricePoisha: p.variants[0]?.price ?? 0,
            quantity: 1,
          })),
        }}
      />
      {basePath === '/search' && query.q && (
        <AnalyticsView
          key={`search-${JSON.stringify(query)}`}
          event={{ name: 'search', resultCount: result.total }}
        />
      )}
      <nav className={`breadcrumbs ${styles.breadcrumbs}`} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <Icon name="chevron" size={11} />
        <span aria-current="page">{title}</span>
      </nav>
      <header className={`page-heading ${styles.heading}`}>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </header>
      <div className={styles.toolbar}>
        <div className={styles.count}>
          <span>
            {result.total} {result.total === 1 ? 'find' : 'finds'}
          </span>
          {activeFilters.length > 0 && (
            <Link href={clearPath}>Clear filters ({activeFilters.length})</Link>
          )}
        </div>
        <div className={styles.toolbarControls}>
          <MobileFilters
            filters={filters}
            query={query}
            basePath={basePath}
            fixedCategory={fixedCategory}
          />
          <CatalogControls query={query} />
        </div>
      </div>
      {activeFilters.length > 0 && (
        <div className={styles.activeFilters} aria-label="Active filters">
          {activeFilters.map((filter, index) => (
            <span key={`${index}-${filter}`}>{filter}</span>
          ))}
        </div>
      )}
      <div className={styles.listing}>
        <aside className={styles.sidebar} aria-label="Product filters">
          <FilterForm
            filters={filters}
            query={query}
            basePath={basePath}
            fixedCategory={fixedCategory}
          />
        </aside>
        <div>
          {result.products.length ? (
            <div className={styles.productGrid}>
              {result.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Icon name="search" size={30} />
              <h2>No finds just yet</h2>
              <p>Try a broader search, change your price range or explore another category.</p>
              <Link className="button button-secondary" href={clearPath}>
                Clear filters
              </Link>
              <p>
                <Link className="underlined-link" href="/shop">
                  Explore all products <Icon name="arrow" size={14} />
                </Link>
              </p>
            </div>
          )}
          {alternatives.length > 0 && (
            <section className="section" aria-label="Other products">
              <h2>You might also like</h2>
              <div className={styles.productGrid}>
                {alternatives.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}
          {result.pages > 1 && (
            <nav className={styles.pagination} aria-label="Product pages">
              {result.page > 1 ? (
                <Link href={pageHref(result.page - 1)}>Previous</Link>
              ) : (
                <span>Previous</span>
              )}
              <div>
                {Array.from(
                  { length: Math.min(7, result.pages) },
                  (_, offset) => Math.max(0, Math.min(result.page - 4, result.pages - 7)) + offset
                ).map((index) => (
                  <Link
                    href={pageHref(index + 1)}
                    key={index}
                    aria-current={index + 1 === result.page ? 'page' : undefined}
                  >
                    {index + 1}
                  </Link>
                ))}
              </div>
              {result.page < result.pages ? (
                <Link href={pageHref(result.page + 1)}>
                  Next <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <span>Next</span>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}

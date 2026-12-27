import Link from '@/components/ui/link'
import { getCategories, getCollections, getProducts } from '@/features/catalog/catalog.queries'
import { api } from '@/lib/api/client'
import { mapProduct } from '@/features/catalog/catalog.mapping'
import { ProductCard } from '@/components/products/product-card'
import { RecentProducts } from '@/features/recently-viewed/recent-products'
import productStyles from '@/components/products/products.module.css'
import styles from './home.module.css'
import { HeroCarousel } from './hero-carousel'
const categoryImages: Record<string, string> = {
  electronics: '/images/headphones.webp',
  accessories: '/images/tote.webp',
}

export async function loadPage() {
  const [categories, collections, arrivals, bestsellers, searches, sales, hero] = await Promise.all(
    [
      getCategories(),
      getCollections(),
      api('get_discovery_new_arrivals'),
      api('get_discovery_best_sellers').catch(() => null),
      api('get_discovery_popular_searches').catch(() => null),
      getProducts({ onSale: true }).catch(() => null),
      api('get_homepage_hero').catch(() => null),
    ]
  )
  const featuredCategories = categories.filter(
    ({ slug }) => !/^(demo-)?home-(and-)?living$/.test(slug)
  )
  const groups = []
  const used = new Set<string>()
  const sources = [
    { title: 'Deals', href: '/shop?onSale=true', items: sales?.products ?? [], minimum: 2 },
    {
      title: 'New arrivals',
      href: '/shop?sort=newest',
      items: arrivals.data.map(mapProduct),
      minimum: 1,
    },
    {
      title: 'Best sellers',
      href: '/shop?sort=best_selling',
      items: bestsellers?.data.map(mapProduct) ?? [],
      minimum: 1,
    },
  ]
  for (const source of sources) {
    const items = source.items.filter((item) => !used.has(item.id)).slice(0, 8)
    if (items.length < source.minimum) continue
    items.forEach((item) => used.add(item.id))
    groups.push({ ...source, items })
  }
  return (
    <>
      <HeroCarousel slides={hero?.data.slides ?? []} />
      {featuredCategories.length > 0 && (
        <section className="container section">
          <div className="section-heading">
            <h2>Shop by category</h2>
          </div>
          <div className={`link-grid ${styles.categoryGrid}`}>
            {featuredCategories.map((category) => {
              const image = category.image || categoryImages[category.slug.replace(/^demo-/, '')]
              return (
                <Link
                  className={`panel ${styles.categoryCard}`}
                  key={category.id}
                  href={`/categories/${category.slug}`}
                >
                  <div>
                    <h3>{category.name}</h3>
                    {category.description && <p>{category.description}</p>}
                  </div>
                  {image && <img src={image} alt="" width={88} height={88} loading="lazy" />}
                </Link>
              )
            })}
          </div>
        </section>
      )}
      {collections.length > 0 && (
        <section className="container section">
          <div className="section-heading">
            <h2>Selected collections</h2>
            <Link href="/collections">View collections</Link>
          </div>
          <div className="link-grid">
            {collections.slice(0, 3).map((c) => (
              <Link className="panel" href={`/collections/${c.slug}`} key={c.id}>
                <h3>{c.name}</h3>
                <p>{c.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
      {groups.map(({ title, href, items }) => (
        <section className="container section" key={title}>
          <div className="section-heading">
            <h2>{title}</h2>
            <Link href={href}>View all</Link>
          </div>
          <div className={productStyles.grid}>
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ))}
      {!groups.length && (
        <section className="container section">
          <div className="empty-state">
            <h2>No products yet</h2>
            <p>Check back for new arrivals.</p>
          </div>
        </section>
      )}
      {!!searches?.data.searches.length && (
        <section className="container section">
          <h2>Popular searches</h2>
          <div className="actions">
            {searches.data.searches.map((s) => (
              <Link
                className="underlined-link"
                href={`/search?q=${encodeURIComponent(s.term)}`}
                key={s.term}
              >
                {s.term}
              </Link>
            ))}
          </div>
        </section>
      )}
      <RecentProducts />
    </>
  )
}

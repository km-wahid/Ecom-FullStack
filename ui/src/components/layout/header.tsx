import { useEffect, useRef, useState } from 'react'
import { useLocation } from '@/routing/navigation'
import Link from '@/components/ui/link'
import { getCategories } from '@/features/catalog/catalog.queries'
import { store } from '@/lib/settings'
import { HeaderControls, MobileMenu, SearchBox } from './header-controls'
import { Icon } from '../ui/icon'
import styles from './layout.module.css'

export function Header() {
  const location = useLocation()
  const [categories, setCategories] = useState<Awaited<ReturnType<typeof getCategories>>>([])
  const categoryStrip = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState({ previous: false, next: false })
  function updateScroll() {
    const strip = categoryStrip.current
    if (strip)
      setScroll({
        previous: strip.scrollLeft > 1,
        next: strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1,
      })
  }
  useEffect(() => {
    const strip = categoryStrip.current
    if (!strip) return
    const observer = new ResizeObserver(updateScroll)
    observer.observe(strip)
    updateScroll()
    return () => observer.disconnect()
  }, [categories])
  useEffect(() => {
    let active = true
    getCategories()
      .then((result) => {
        if (active) setCategories(result)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return (
    <>
      <header className={styles.header}>
        <div className={`container ${styles.headerMain}`}>
          <div className={styles.logoGroup}>
            <MobileMenu categories={categories} />
            <Link href="/" className={styles.wordmark} aria-label={`${store.name} home`}>
              {store.name}
              <span className={styles.logoDot}>.</span>
            </Link>
          </div>
          <SearchBox />
          <HeaderControls />
        </div>
        <div className={styles.categoryRow}>
          <nav className={`container ${styles.navigation}`} aria-label="Main navigation">
            <MobileMenu categories={categories} label="All categories" desktop />
            <div className={styles.categoryStrip} ref={categoryStrip} onScroll={updateScroll}>
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/categories/${category.slug}`}
                  aria-current={
                    location.split('?')[0] === `/categories/${category.slug}` ? 'page' : undefined
                  }
                >
                  <Icon
                    name={
                      category.slug.includes('electronics')
                        ? 'device'
                        : category.slug.includes('home')
                          ? 'home'
                          : category.slug.includes('accessories')
                            ? 'bag'
                            : 'box'
                    }
                  />
                  {category.name}
                </Link>
              ))}
              <Link
                href="/shop?sort=newest"
                aria-current={location === '/shop?sort=newest' ? 'page' : undefined}
              >
                <Icon name="sparkle" />
                New arrivals
              </Link>
              <Link
                href="/collections"
                aria-current={location === '/collections' ? 'page' : undefined}
              >
                <Icon name="grid" />
                Collections
              </Link>
              <Link href="/support" aria-current={location === '/support' ? 'page' : undefined}>
                <Icon name="support" />
                Support
              </Link>
            </div>
            {(scroll.previous || scroll.next) && (
              <div className={styles.categoryArrows}>
                <button
                  type="button"
                  aria-label="Previous categories"
                  disabled={!scroll.previous}
                  onClick={() => categoryStrip.current?.scrollBy({ left: -300 })}
                >
                  <Icon name="chevron" size={17} />
                </button>
                <button
                  type="button"
                  aria-label="More categories"
                  disabled={!scroll.next}
                  onClick={() => categoryStrip.current?.scrollBy({ left: 300 })}
                >
                  <Icon name="chevron" size={17} />
                </button>
              </div>
            )}
          </nav>
        </div>
      </header>
      <nav className={styles.mobileBar} aria-label="Mobile shopping">
        <Link href="/" aria-current={location.split('?')[0] === '/' ? 'page' : undefined}>
          <Icon name="home" />
          Home
        </Link>
        <MobileMenu categories={categories} label="Categories" />
        <Link href="/cart" aria-current={location.split('?')[0] === '/cart' ? 'page' : undefined}>
          <Icon name="bag" />
          Cart
        </Link>
        <Link
          href="/account"
          aria-current={location.split('?')[0] === '/account' ? 'page' : undefined}
        >
          <Icon name="account" />
          Account
        </Link>
      </nav>
    </>
  )
}

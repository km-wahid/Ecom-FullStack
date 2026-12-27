import Link from '@/components/ui/link'
import { store } from '@/lib/settings'
import { useEffect, useRef, useState } from 'react'
import { api } from '@/lib/api/client'
import { useRouter } from '@/routing/navigation'
import type { Product } from '@/lib/api/contracts'
import { useShopping } from '@/features/cart/shopping-provider'
import { Icon } from '../ui/icon'
import { Spinner } from '../ui/loading'
import { Dialog } from '../ui/dialog'
import type { Category } from '@/features/catalog/catalog.types'
import { CartContents } from '../shopping/cart-contents'
import styles from './layout.module.css'

export function HeaderControls() {
  const { lines, wishlist, cartOpen, setCartOpen, ready, pending, user } = useShopping()
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  return (
    <>
      <div className={styles.headerActions}>
        <details
          className={styles.accountMenu}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') event.currentTarget.open = true
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'mouse') return
            if (
              !event.currentTarget
                .querySelector('.' + styles.accountLinks)
                ?.contains(document.activeElement)
            )
              event.currentTarget.open = false
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !event.currentTarget.open) return
            event.currentTarget.open = false
            event.currentTarget.querySelector('summary')?.focus()
          }}
        >
          <summary
            onClick={(event) => {
              const pointer = event.nativeEvent
              if (
                pointer instanceof PointerEvent &&
                pointer.pointerType === 'mouse' &&
                event.currentTarget.closest('details')?.open
              )
                event.preventDefault()
            }}
          >
            <Icon name="account" />
            <span>
              <small>{user ? 'Your account' : 'Sign in'}</small>Account
            </span>
            <Icon name="chevron" size={15} />
          </summary>
          <div
            className={styles.accountLinks}
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest('a')) {
                const menu = event.currentTarget.closest('details')
                if (menu) menu.open = false
              }
            }}
          >
            {!user && (
              <Link href="/login">
                <Icon name="account" size={18} /> Sign in
              </Link>
            )}
            <Link href="/account">
              <Icon name="account" size={18} /> Your account
            </Link>
            <Link href="/account/orders">
              <Icon name="bag" size={18} /> Orders
            </Link>
            {user && (
              <Link href="/track-order">
                <Icon name="box" size={18} /> Track order
              </Link>
            )}
          </div>
        </details>
        <Link
          href="/wishlist"
          className={styles.headerAction}
          aria-label={`Wishlist, ${wishlist.length} saved products`}
        >
          <Icon name="heart" />
          <span className={styles.actionLabel}>Wishlist</span>
          {wishlist.length > 0 && <span className={styles.count}>{wishlist.length}</span>}
        </Link>
        <button
          className={styles.headerAction}
          onClick={() => setCartOpen(true)}
          aria-label={ready ? `Open bag, ${count} items` : 'Open bag, loading items'}
          aria-busy={!ready || pending}
        >
          <Icon name="bag" />
          <span className={styles.actionLabel}>Cart</span>
          <span className={styles.count}>{ready ? count : <Spinner />}</span>
        </button>
      </div>
      <Dialog open={cartOpen} onClose={() => setCartOpen(false)} title="Your shopping bag">
        <CartContents mini onNavigate={() => setCartOpen(false)} />
      </Dialog>
    </>
  )
}

export function MobileMenu({
  categories,
  label,
  desktop,
}: {
  categories: Category[]
  label?: string
  desktop?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        className={
          desktop
            ? styles.allCategories
            : label
              ? styles.mobileCategory
              : `icon-button ${styles.menuButton}`
        }
        aria-label={label ?? 'Open navigation'}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name={label ? 'grid' : 'menu'} />
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Explore ${store.name}`}>
        <nav
          className={styles.mobileNav}
          aria-label={desktop ? 'Browse categories' : 'Mobile navigation'}
        >
          <Link href="/shop" onClick={() => setOpen(false)}>
            Shop all
          </Link>
          {categories.map((category) => (
            <Link
              href={`/categories/${category.slug}`}
              key={category.slug}
              onClick={() => setOpen(false)}
            >
              {category.name}
              <Icon name="arrow" size={18} />
            </Link>
          ))}
          <Link href="/shop?sort=newest" onClick={() => setOpen(false)}>
            New arrivals
          </Link>
          <Link href="/account" onClick={() => setOpen(false)}>
            Account
          </Link>
          <Link href="/support" onClick={() => setOpen(false)}>
            Support
          </Link>
          <Link href="/collections" onClick={() => setOpen(false)}>
            Collections
          </Link>
          <Link href="/information/about" onClick={() => setOpen(false)}>
            Our story
          </Link>
        </nav>
      </Dialog>
    </>
  )
}

export function SearchBox() {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<{
    query: string
    products: Product[]
    alternatives: boolean
  }>()
  const input = useRef<HTMLInputElement>(null)
  const firstSuggestion = useRef<HTMLUListElement>(null)
  const router = useRouter()
  const query = value.trim()

  useEffect(() => {
    if (!open || query.length < 2) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({ q: query, perPage: '6' })
      try {
        const matches = await api('get_products', { query: params, signal: controller.signal })
        const alternatives = matches.data.length === 0
        const products = alternatives
          ? (
              await api('get_products', {
                query: new URLSearchParams({ perPage: '6', sort: 'newest' }),
                signal: controller.signal,
              })
            ).data
          : matches.data
        if (!controller.signal.aborted) setResult({ query, products, alternatives })
      } catch {
        if (!controller.signal.aborted) setResult(undefined)
      }
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query])

  const suggestions = open && query.length >= 2 && result?.query === query ? result : undefined

  return (
    <form
      action="/search"
      className={styles.search}
      role="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          input.current?.focus()
          setOpen(false)
        }
      }}
      onSubmit={(event) => {
        event.preventDefault()
        setOpen(false)
        router.push(query ? '/search?' + new URLSearchParams({ q: query }) : '/search')
      }}
    >
      <Icon name="search" size={17} />
      <label className="sr-only" htmlFor="site-search">
        Search products
      </label>
      <input
        ref={input}
        id="site-search"
        type="search"
        name="q"
        value={value}
        placeholder="Search products"
        autoComplete="off"
        maxLength={120}
        aria-controls={suggestions ? 'site-search-suggestions' : undefined}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setValue(event.target.value)
          setOpen(true)
        }}
        onKeyDown={(event) => {
          const first = firstSuggestion.current?.querySelector('a')
          if (event.key === 'ArrowDown' && first) {
            event.preventDefault()
            first.focus()
          }
        }}
      />
      <button type="submit" aria-label="Search">
        <Icon name="search" size={19} />
      </button>
      {suggestions && (
        <div className={styles.suggestions} id="site-search-suggestions">
          <p role="status">
            {suggestions.alternatives
              ? suggestions.products.length
                ? 'No matches. You might also like:'
                : 'No matching products.'
              : 'Suggested products'}
          </p>
          <ul ref={firstSuggestion}>
            {suggestions.products.map((product) => (
              <li key={product.id}>
                <Link
                  href={'/search?' + new URLSearchParams({ q: product.name })}
                  onClick={() => {
                    setValue(product.name)
                    setOpen(false)
                  }}
                >
                  {product.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  )
}

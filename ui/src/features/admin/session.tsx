import { LoadingSkeleton, LoadingIndicator } from '@/components/ui/loading'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react'
import Link from '@/components/ui/link'
import { usePathname, useRouter } from '@/routing/navigation'
import { api, ApiError, errorMessage, onSessionExpired } from '@/lib/api/client'
import type { Admin, Responses } from '@/lib/api/contracts'
import { canUse } from './permissions'
import { store } from '@/lib/settings'
import { useAction, ActionStatus } from '@/components/forms/remote'
import styles from './admin.module.css'
type Session = {
  admin: Admin | null
  refresh: () => Promise<void>
  setSessionAdmin: (admin: Admin) => void
}
const Context = createContext<Session | null>(null)
export function AdminShell({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{
    admin: Admin | null
    status: 'loading' | 'ready' | 'error'
    error: string
  }>({ admin: null, status: 'loading', error: '' })
  const pathname = usePathname(),
    router = useRouter(),
    action = useAction()
  const version = useRef(0)
  const refreshController = useRef<AbortController | null>(null)
  const refresh = useCallback(() => {
    refreshController.current?.abort()
    const controller = new AbortController()
    refreshController.current = controller
    const current = ++version.current
    return api('get_admin_account_profile', { signal: controller.signal })
      .then((r) => {
        if (current === version.current && !controller.signal.aborted)
          setSession({ admin: r.data.admin, status: 'ready', error: '' })
      })
      .catch((e) => {
        if (current === version.current && !controller.signal.aborted)
          setSession({
            admin: null,
            status: e instanceof ApiError && e.status === 401 ? 'ready' : 'error',
            error: e instanceof ApiError && e.status === 401 ? '' : errorMessage(e),
          })
      })
  }, [])
  const invalidate = useCallback(() => {
    version.current++
    refreshController.current?.abort()
  }, [])
  const setSessionAdmin = useCallback(
    (admin: Admin) => {
      invalidate()
      setSession({ admin, status: 'ready', error: '' })
    },
    [invalidate]
  )
  useEffect(() => {
    void refresh()
    return invalidate
  }, [refresh, invalidate])
  useEffect(
    () =>
      onSessionExpired(() => {
        version.current++
        setSession({ admin: null, status: 'ready', error: '' })
      }, 'admin'),
    []
  )
  useEffect(() => {
    if (session.status === 'ready' && !session.admin && pathname !== '/admin/login')
      router.replace('/admin/login')
  }, [session.status, session.admin, pathname, router])
  const admin = session.admin
  function active(href: string) {
    return pathname === href || (href !== '/admin' && pathname.startsWith(href + '/'))
      ? 'page'
      : undefined
  }
  return (
    <Context.Provider value={{ admin, refresh, setSessionAdmin }}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/admin" className={styles.brand}>
            {store.name} <span>Admin</span>
          </Link>
          <Link href="/">Open storefront</Link>
          {admin && (
            <>
              <span>{admin.fullName}</span>
              <button
                className="text-button"
                disabled={action.busy}
                onClick={() => void action.run(refresh)}
              >
                Refresh access
              </button>
              <button
                className="text-button"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api('delete_admin_auth_session')
                    version.current++
                    setSession({ admin: null, status: 'ready', error: '' })
                    router.replace('/admin/login')
                  })
                }
              >
                Sign out of admin
              </button>
            </>
          )}
        </header>
        {admin && (
          <nav className={styles.nav} aria-label="Admin navigation">
            <Link href="/admin" aria-current={active('/admin')}>
              Overview
            </Link>
            {canUse(admin, 'get_admin_orders') && (
              <Link href="/admin/orders" aria-current={active('/admin/orders')}>
                Orders
              </Link>
            )}
            {canUse(admin, 'put_admin_homepage_hero_slot') && (
              <Link href="/admin/homepage" aria-current={active('/admin/homepage')}>
                Homepage slides
              </Link>
            )}
            {canUse(admin, 'get_admin_products') && (
              <Link href="/admin/products" aria-current={active('/admin/products')}>
                Products
              </Link>
            )}
            {(canUse(admin, 'get_admin_categories') || canUse(admin, 'post_admin_categories')) && (
              <Link href="/admin/categories" aria-current={active('/admin/categories')}>
                Categories
              </Link>
            )}
            {(canUse(admin, 'get_admin_brands') || canUse(admin, 'post_admin_brands')) && (
              <Link href="/admin/brands" aria-current={active('/admin/brands')}>
                Brands
              </Link>
            )}
            {(canUse(admin, 'get_admin_attributes') || canUse(admin, 'post_admin_attributes')) && (
              <Link href="/admin/attributes" aria-current={active('/admin/attributes')}>
                Attributes
              </Link>
            )}
            {canUse(admin, 'post_admin_products') && !canUse(admin, 'get_admin_products') && (
              <Link href="/admin/products/new">Create product</Link>
            )}
            {canUse(admin, 'post_admin_inventory_adjustments') && (
              <Link href="/admin/inventory" aria-current={active('/admin/inventory')}>
                Inventory
              </Link>
            )}
            {canUse(admin, 'get_admin_staff') && (
              <>
                <Link href="/admin/staff" aria-current={active('/admin/staff')}>
                  Staff
                </Link>
              </>
            )}
            {canUse(admin, 'get_admin_roles') && (
              <Link href="/admin/roles" aria-current={active('/admin/roles')}>
                Roles and permissions
              </Link>
            )}
          </nav>
        )}
        <main id="main" tabIndex={-1} className={styles.main}>
          <ActionStatus action={action} pendingLabel="Updating staff session…" />
          {pathname === '/admin/login' ? (
            children
          ) : session.status === 'loading' ? (
            <LoadingSkeleton label="Checking staff access…" kind="list" />
          ) : session.status === 'error' ? (
            <div className="panel form-stack" role="alert">
              <p>{session.error}</p>
              <button
                className="button"
                disabled={action.busy}
                onClick={() => void action.run(refresh)}
              >
                Retry staff connection
              </button>
            </div>
          ) : admin ? (
            children
          ) : (
            <LoadingIndicator label="Redirecting to staff sign in…" />
          )}
        </main>
      </div>
    </Context.Provider>
  )
}
export function useAdmin() {
  const context = useContext(Context)
  if (!context) throw new Error('Staff context is required.')
  return context
}
export function AdminAccess({
  operation,
  children,
}: {
  operation: keyof Responses
  children: ReactNode
}) {
  const { admin } = useAdmin()
  if (!canUse(admin, operation))
    return (
      <section className="panel">
        <h1>Access unavailable</h1>
        <p>
          Your staff account does not have permission to use this section. Ask the store owner to
          review your access.
        </p>
      </section>
    )
  return children
}

export function Allowed({
  operation,
  children,
}: {
  operation: keyof Responses
  children: ReactNode
}) {
  const { admin } = useAdmin()
  return canUse(admin, operation) ? children : null
}

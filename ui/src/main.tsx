import { Component, Suspense, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import StorefrontLayout from '@/app/(storefront)/layout'
import AdminLayout from '@/app/admin/layout'
import Loading from '@/app/loading'
import AdminLoading from '@/app/admin/loading'
import NotFound from '@/app/not-found'
import AdminNotFound from '@/app/admin/not-found'
import ErrorPage from '@/app/error'
import AdminError from '@/app/admin/error'
import { RouteNotFound, RouteRedirect, useLocation, useRouter } from '@/routing/navigation'
import { routes } from '@/routing/routes'
import { store } from '@/lib/settings'
import '@/app/globals.css'

function matchRoute(pathname: string) {
  const segments = pathname.replace(/\/$/, '').split('/')
  for (const [pattern, load] of Object.entries(routes)) {
    const parts = pattern.replace(/\/$/, '').split('/')
    if (parts.length !== segments.length) continue
    const params: Record<string, string> = {}
    if (
      parts.every((part, index) => {
        if (!part.startsWith(':')) return part === segments[index]
        try {
          params[part.slice(1)] = decodeURIComponent(segments[index])
          return true
        } catch {
          return false
        }
      })
    )
      return { load, params }
  }
}

type View = { content: ReactNode; title?: string; description?: string }
const defaultDescription = 'Discover home, kitchen, lifestyle and tech essentials in Bangladesh.'

class PageBoundary extends Component<
  { children: ReactNode; admin: boolean; reset: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      const Error = this.props.admin ? AdminError : ErrorPage
      return <Error reset={this.props.reset} />
    }
    return this.props.children
  }
}

function RouteView({ url, admin, retry }: { url: string; admin: boolean; retry: () => void }) {
  const router = useRouter()
  const [view, setView] = useState<View>()
  const Pending = admin ? AdminLoading : Loading
  const Missing = admin ? AdminNotFound : NotFound
  const Error = admin ? AdminError : ErrorPage

  useEffect(() => {
    let active = true
    const current = new URL(url, location.origin)
    const route = matchRoute(current.pathname)
    if (!route) {
      document.title = `Page unavailable | ${store.name}`
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', defaultDescription)
      return
    }
    const { load, params } = route
    const searchParams = Object.fromEntries(
      [...new Set(current.searchParams.keys())].map((key) => {
        const values = current.searchParams.getAll(key)
        return [key, values.length === 1 ? values[0] : values]
      })
    )
    load()
      .then(async ({ default: Page, loadPage, metadata }) => {
        if (!active) return
        const content = loadPage ? await loadPage({ params, searchParams }) : Page && <Page />
        if (active) setView({ content, ...metadata })
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof RouteRedirect) {
          router.replace(error.message)
          return
        }
        setView(
          error instanceof RouteNotFound
            ? { content: <Missing />, title: 'Page unavailable' }
            : { content: <Error reset={retry} />, title: 'Page unavailable' }
        )
      })
    return () => {
      active = false
    }
  }, [url, router, Missing, Error, retry])

  useEffect(() => {
    if (!view) return
    document.title = view.title ? `${view.title} | ${store.name}` : store.name
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', view.description ?? defaultDescription)
  }, [view])

  if (!matchRoute(url.split('?')[0])) return <Missing />
  return <Suspense fallback={<Pending />}>{view ? view.content : <Pending />}</Suspense>
}

function Application() {
  const url = useLocation()
  const pathname = url.split('?')[0]
  const admin = pathname === '/admin' || pathname.startsWith('/admin/')
  const Layout = admin ? AdminLayout : StorefrontLayout
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Layout>
        <PageBoundary key={`${url}:${attempt}`} reset={retry} admin={admin}>
          <RouteView url={url} admin={admin} retry={retry} />
        </PageBoundary>
      </Layout>
    </>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
createRoot(root).render(<Application />)

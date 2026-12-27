import { useMemo, useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

export function useLocation() {
  return useSyncExternalStore(subscribe, () => location.pathname + location.search)
}

export function usePathname() {
  return useLocation().split('?')[0]
}

export function useSearchParams() {
  const url = useLocation()
  return useMemo(() => new URL(url, location.origin).searchParams, [url])
}

function navigate(href: string, replace: boolean, scroll = true) {
  if (replace) history.replaceState(null, '', href)
  else history.pushState(null, '', href)
  window.dispatchEvent(new PopStateEvent('popstate'))
  if (scroll) window.scrollTo(0, 0)
}

const router = {
  push: (href: string, options?: { scroll?: boolean }) => navigate(href, false, options?.scroll),
  replace: (href: string, options?: { scroll?: boolean }) => navigate(href, true, options?.scroll),
}

export function useRouter() {
  return router
}

export class RouteNotFound extends Error {}
export class RouteRedirect extends Error {}

export function notFound(): never {
  throw new RouteNotFound()
}

export function redirect(href: string): never {
  throw new RouteRedirect(href)
}

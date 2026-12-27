import { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from '@/routing/navigation'
import type { AnalyticsEvent } from './events'
import { analyticsPayload } from './payload'
import { safePage } from './events'
import { analyticsEnabled, installTracking, measurementId, track } from './track'
declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}
export function AnalyticsProvider() {
  const pathname = usePathname(),
    params = useSearchParams(),
    navigation = `${pathname}?${params}`,
    last = useRef('')
  useEffect(() => {
    if (last.current === navigation) return
    last.current = navigation
    track({ name: 'page_view', path: pathname })
  }, [navigation, pathname])
  useEffect(() => {
    if (!analyticsEnabled) return
    window.dataLayer ??= []
    function send(...args: unknown[]) {
      window.dataLayer?.push(args)
    }
    send('js', new Date())
    send('config', measurementId, {
      send_page_view: false,
      page_location: `${location.origin}${safePage(location.pathname)}`,
      page_referrer: '',
      page_title: safePage(location.pathname),
    })
    const stop = installTracking((event) =>
      send('event', event.name, {
        ...analyticsPayload(event),
        page_location: `${location.origin}${safePage(location.pathname)}`,
        page_referrer: '',
        page_title: safePage(location.pathname),
      })
    )
    if (!document.getElementById('chinashop-ga4')) {
      const script = document.createElement('script')
      script.id = 'chinashop-ga4'
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
      script.async = true
      document.head.append(script)
    }
    return stop
  }, [])
  return null
}
export function AnalyticsView({ event }: { event: AnalyticsEvent }) {
  const sent = useRef(false)
  useEffect(() => {
    if (!sent.current) {
      sent.current = true
      track(event)
    }
  }, [event])
  return null
}

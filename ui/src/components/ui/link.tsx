import type { ComponentProps } from 'react'
import { useRouter } from '@/routing/navigation'

export default function Link({ onClick, ...props }: ComponentProps<'a'>) {
  const router = useRouter()
  return (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey ||
          props.download != null ||
          (props.target && props.target !== '_self')
        )
          return
        const url = new URL(event.currentTarget.href)
        if (url.origin !== location.origin || url.hash || url.pathname.startsWith('/api/')) return
        event.preventDefault()
        router.push(url.pathname + url.search)
      }}
    />
  )
}

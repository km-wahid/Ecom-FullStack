import type { CSSProperties } from 'react'

type IconName =
  | 'search'
  | 'bag'
  | 'heart'
  | 'arrow'
  | 'close'
  | 'menu'
  | 'minus'
  | 'plus'
  | 'chevron'
  | 'check'
  | 'leaf'
  | 'box'
  | 'sliders'
  | 'trash'
  | 'expand'
  | 'account'
  | 'home'
  | 'grid'
  | 'device'
  | 'sparkle'
  | 'support'
  | 'eye'
  | 'eye-off'
const paths: Record<IconName, React.ReactNode> = {
  'search': (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  'bag': (
    <>
      <path d="M5 7h14l1 14H4L5 7Z" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2" />
    </>
  ),
  'heart': (
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
  ),
  'arrow': (
    <>
      <path d="M4 12h16M14 6l6 6-6 6" />
    </>
  ),
  'close': <path d="m6 6 12 12M6 18 18 6" />,
  'menu': <path d="M4 6h16M4 12h16M4 18h16" />,
  'minus': <path d="M5 12h14" />,
  'plus': <path d="M5 12h14M12 5v14" />,
  'chevron': <path d="m9 5 7 7-7 7" />,
  'check': <path d="m5 12 4 4L19 6" />,
  'leaf': (
    <>
      <path d="M20 3C9 2 2 7 5 15c8 7 16-1 15-12Z" />
      <path d="M3 22 15 9" />
    </>
  ),
  'box': (
    <>
      <path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z" />
      <path d="m3 7 9 5 9-5M12 12v10M7.5 4.5l9 5" />
    </>
  ),
  'sliders': (
    <>
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2" />
      <circle cx="15" cy="17" r="2" />
    </>
  ),
  'trash': (
    <>
      <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" />
    </>
  ),
  'account': (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </>
  ),
  'home': <path d="m3 11 9-8 9 8v9H3zM10 20v-6h4v6" />,
  'grid': <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />,
  'device': (
    <>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M10 18h4" />
    </>
  ),
  'sparkle': <path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z" />,
  'support': <path d="M21 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4ZM8 11h.01M12 11h.01M16 11h.01" />,
  'eye': (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'eye-off': (
    <>
      <path d="M2 12s4-7 10-7c6 0 10 7 10 7s-4 7-10 7c-6 0-10-7-10-7ZM4 4l16 16" />
    </>
  ),
  'expand': <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" />,
}

export function Icon({
  name,
  size = 20,
  style,
}: {
  name: IconName
  size?: number
  style?: CSSProperties
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      {paths[name]}
    </svg>
  )
}

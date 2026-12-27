import { useEffect, useRef, useState } from 'react'
import Link from '@/components/ui/link'
import type { Responses } from '@/lib/api/contracts'
import styles from './home.module.css'

type Slide = Responses['get_homepage_hero']['data']['slides'][number]
const fallback = {
  slot: 1,
  title: 'Good finds. For every day.',
  linkUrl: '/shop',
  imageUrl: '/images/hero.webp',
}

export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const items = slides.length ? slides : [fallback]
  const count = items.length
  const slide = items[index % count]

  useEffect(() => {
    if (count < 2 || hovered || focused) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (!motion.matches && !document.hidden) setIndex((current) => (current + 1) % count)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [count, hovered, focused])

  return (
    <section
      className={`container ${styles.hero}`}
      aria-label="Featured shopping"
      aria-roledescription={count > 1 ? 'carousel' : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <div className={styles.heroCopy}>
        <h1>{slide.title}</h1>
        <Link className="button" href={slide.linkUrl}>
          Explore the collection
        </Link>
      </div>
      <div
        className={styles.heroImage}
        onTouchStart={(event) => {
          const touch = event.touches[0]
          touchStart.current = { x: touch.clientX, y: touch.clientY }
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current
          touchStart.current = null
          if (!start || count < 2) return
          const touch = event.changedTouches[0]
          const x = touch.clientX - start.x
          if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(touch.clientY - start.y))
            setIndex((current) => (current + (x < 0 ? 1 : count - 1)) % count)
        }}
      >
        <img
          src={slide.imageUrl}
          alt={
            slide.imageUrl === fallback.imageUrl ? 'Everyday lifestyle inspiration' : slide.title
          }
          fetchPriority={index === 0 ? 'high' : 'auto'}
        />
      </div>
      {count > 1 && (
        <div className={styles.heroDots}>
          {items.map((item, position) => (
            <button
              type="button"
              key={item.slot}
              aria-label={`Show slide ${position + 1}`}
              aria-current={index === position ? 'true' : undefined}
              onClick={() => setIndex(position)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

import type Banner from '#models/banner'

const defaults = [
  ['Good finds. For every day.', '/shop', 'hero.webp'],
  ['Refresh your workspace', '/search?q=lamp', 'lamp.webp'],
  ['Essentials for your routine', '/search?q=bottle', 'bottle.webp'],
  ['Find your next tech essential', '/shop', 'headphones.webp'],
  ['Make yourself at home', '/collections', 'mug.webp'],
  ['Take the essentials with you', '/collections', 'tote.webp'],
]

export function heroSlides(banners: Banner[]) {
  return defaults.map(([title, linkUrl, image], index) => {
    const slot = index + 1
    const banner = banners.find((row) => row.sortOrder === slot)
    return {
      slot,
      title: banner?.title ?? title,
      linkUrl: banner?.linkUrl ?? linkUrl,
      imageUrl: banner?.imageKey
        ? `/api/v1/homepage/hero/${slot}/image?v=${banner.updatedAt.toMillis()}`
        : `/images/${image}`,
    }
  })
}

import { useState } from 'react'
import type { Product } from '@/features/catalog/catalog.types'
import { ProductImage } from './product-image'
import { Dialog } from '../ui/dialog'
import { Icon } from '../ui/icon'
import styles from './products.module.css'

export function ProductGallery({
  product,
  initialIndex = 0,
}: {
  product: Product
  initialIndex?: number
}) {
  const [index, setIndex] = useState(initialIndex)
  const [expanded, setExpanded] = useState(false)
  const [startX, setStartX] = useState<number | null>(null)
  const next = () => setIndex((current) => (current + 1) % Math.max(1, product.images.length))
  const previous = () =>
    setIndex(
      (current) => (current - 1 + product.images.length) % Math.max(1, product.images.length)
    )
  return (
    <div className={styles.gallery}>
      <div
        className={styles.mainImage}
        onTouchStart={(event) => setStartX(event.touches[0].clientX)}
        onTouchEnd={(event) => {
          if (startX !== null) {
            const distance = startX - event.changedTouches[0].clientX
            if (Math.abs(distance) > 45) {
              if (distance > 0) next()
              else previous()
            }
          }
          setStartX(null)
        }}
      >
        <div
          className={styles.zoomFrame}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return
            const frame = event.currentTarget
            const bounds = frame.getBoundingClientRect()
            frame.style.setProperty(
              '--zoom-x',
              `${((event.clientX - bounds.left) / bounds.width) * 100}%`
            )
            frame.style.setProperty(
              '--zoom-y',
              `${((event.clientY - bounds.top) / bounds.height) * 100}%`
            )
          }}
        >
          <ProductImage
            key={index}
            src={product.images[index] ?? ''}
            alt={product.imageAlts?.[index] ?? product.name}
            priority
            sizes="(max-width: 700px) 100vw, 50vw"
          />
        </div>
        <button
          className={`icon-button ${styles.expand}`}
          aria-label="Enlarge product image"
          disabled={!product.images.length}
          onClick={() => setExpanded(true)}
        >
          <Icon name="expand" />
        </button>
      </div>
      {product.images.length > 1 && (
        <>
          <div className={styles.thumbnails}>
            {product.images.map((src, position) => (
              <button
                className={styles.thumbnail}
                key={src}
                aria-label={`View image ${position + 1}`}
                aria-pressed={position === index}
                onClick={() => setIndex(position)}
              >
                <ProductImage src={src} alt="" sizes="76px" />
              </button>
            ))}
          </div>
          <div className={styles.galleryNav}>
            <button className="text-button" onClick={previous}>
              Previous image
            </button>
            <span aria-live="polite">
              {index + 1} / {product.images.length}
            </span>
            <button className="text-button" onClick={next}>
              Next image
            </button>
          </div>
        </>
      )}
      <Dialog open={expanded} onClose={() => setExpanded(false)} title={product.name} wide>
        <div className={styles.enlarged}>
          <ProductImage
            src={product.images[index] ?? ''}
            alt={product.imageAlts?.[index] ?? product.name}
            sizes="90vw"
          />
        </div>
      </Dialog>
    </div>
  )
}

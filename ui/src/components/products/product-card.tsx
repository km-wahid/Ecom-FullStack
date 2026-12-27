import { ProductLink } from './product-link'
import type { Product } from '@/features/catalog/catalog.types'
import { ProductPrice } from './product-price'
import { ProductImage } from './product-image'
import { CardActions, WishlistButton } from './product-controls'
import styles from './products.module.css'

export function ProductCard({ product }: { product: Product }) {
  const cheapest = product.variants.reduce<(typeof product.variants)[number] | undefined>(
    (lowest, variant) => (!lowest || variant.price < lowest.price ? variant : lowest),
    undefined
  )
  return (
    <article className={styles.card}>
      <div className={styles.cardImage}>
        <ProductLink product={product} label={`View ${product.name}`}>
          <ProductImage
            src={product.images[0] ?? ''}
            alt={product.imageAlts?.[0] ?? product.name}
          />
        </ProductLink>
        {product.isNew && <span className={styles.badge}>New arrival</span>}
        <WishlistButton product={product} />
      </div>
      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>
          <ProductLink product={product}>{product.name}</ProductLink>
        </h3>
        {product.subtitle && <p className={styles.cardDescription}>{product.subtitle}</p>}
        <div className={styles.cardPrice}>
          <ProductPrice variant={cheapest} from={product.requiresSelection} />
        </div>
        <CardActions product={product} />
      </div>
    </article>
  )
}

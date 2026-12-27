import type { ProductVariant } from '@/features/catalog/catalog.types'
import { formatMoney } from '@/lib/format/money'
import styles from './products.module.css'

export function ProductPrice({
  variant,
  from = false,
  fallback = 'Price unavailable',
}: {
  variant?: ProductVariant
  from?: boolean
  fallback?: string
}) {
  if (!variant) return <span>{fallback}</span>

  const regular = variant.compareAtPrice ?? 0
  const onSale = regular > variant.price
  const percent = onSale ? Number((BigInt(regular - variant.price) * 100n) / BigInt(regular)) : 0
  return (
    <>
      {percent > 0 && <span className={styles.discount}>{percent}% off</span>}
      <strong>
        {from ? 'From ' : ''}
        {formatMoney(variant.price)}
      </strong>
      {onSale && (
        <del>
          <span className="sr-only">Regular price </span>
          {formatMoney(regular)}
        </del>
      )}
    </>
  )
}

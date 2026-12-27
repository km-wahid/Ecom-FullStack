import Link from '@/components/ui/link'
import { useState } from 'react'
import type { Product } from '@/features/catalog/catalog.types'
import { useShopping } from '@/features/cart/shopping-provider'
import { ProductPrice } from './product-price'
import { Icon } from '../ui/icon'
import { Spinner } from '../ui/loading'
import styles from './products.module.css'
export function WishlistButton({ product, large = false }: { product: Product; large?: boolean }) {
  const { wishlist, toggleWishlist, ready, pending } = useShopping()
  const saved = wishlist.includes(product.id)
  return (
    <button
      className={`${styles.wishlist} ${large ? styles.largeWishlist : ''} ${saved ? styles.saved : ''}`}
      disabled={!ready || pending}
      aria-label={`${saved ? 'Remove' : 'Save'} ${product.name} ${saved ? 'from' : 'to'} wishlist`}
      aria-pressed={saved}
      onClick={() => void toggleWishlist(product.id, product)}
    >
      <Icon name="heart" size={19} />
    </button>
  )
}
export function CardActions({ product }: { product: Product }) {
  const { add, ready, pending } = useShopping()
  const variant = product.variants[0]
  const minimum = variant?.minQuantity ?? 1
  const buttonClass = `button ${styles.cardAdd}`
  const available = product.variants.some(
    (item) => Math.min(item.stock, item.purchaseLimit) >= (item.minQuantity ?? 1)
  )
  if (product.requiresSelection && available) {
    return (
      <Link className={buttonClass} href={`/products/${product.slug}`}>
        Choose options
      </Link>
    )
  }
  return (
    <button
      type="button"
      className={buttonClass}
      disabled={!ready || pending || !available}
      aria-busy={pending}
      onClick={() => {
        if (variant) void add(product.id, variant.id, minimum)
      }}
    >
      {available && pending && <Spinner />}
      {available ? 'Add to cart' : 'Out of stock'}
    </button>
  )
}
export function PurchaseControls({
  product,
  onVariantChange,
}: {
  product: Product
  onVariantChange?: (id: string) => void
}) {
  const { add, ready, pending } = useShopping()
  const [selectedId, setSelectedId] = useState(
    product.requiresSelection ? '' : (product.variants[0]?.id ?? '')
  )
  const variant = product.variants.find((v) => v.id === selectedId)
  const [quantity, setQuantity] = useState(variant?.minQuantity ?? 1)
  const minimum = variant?.minQuantity ?? 1,
    maximum = variant ? Math.min(variant.stock, variant.purchaseLimit) : 0
  const available = !!variant && maximum >= minimum
  return (
    <div className="form-stack">
      <p className={`price ${styles.cardPrice}`} aria-live="polite">
        <ProductPrice
          variant={variant}
          fallback={
            product.variants.length ? 'Select an option to see its price' : 'Currently unavailable'
          }
        />
      </p>
      {product.requiresSelection && (
        <fieldset>
          <legend>Choose an option</legend>
          <div className="actions">
            {product.variants.map((v) => (
              <button
                className="button button-secondary"
                key={v.id}
                aria-pressed={selectedId === v.id}
                onClick={() => {
                  setSelectedId(v.id)
                  setQuantity(v.minQuantity ?? 1)
                  onVariantChange?.(v.id)
                }}
              >
                {v.label}
                {v.stock < (v.minQuantity ?? 1) ? ' Out of stock' : ''}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {variant && (
        <p role="status" className={styles.stock} data-available={available}>
          {available ? 'Available' : 'Out of stock'}
          {available && minimum > 1 ? ` · Minimum quantity ${minimum}` : ''}
        </p>
      )}
      <div className="actions">
        <div className="quantity" role="group" aria-label="Product quantity">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={!available || pending || quantity <= minimum}
            onClick={() =>
              setQuantity((current) => Math.min(maximum, Math.max(minimum, Math.ceil(current) - 1)))
            }
          >
            −
          </button>
          <input
            aria-label="Quantity"
            type="number"
            min={minimum}
            max={maximum}
            value={quantity}
            disabled={!available || pending}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={!available || pending || quantity >= maximum}
            onClick={() =>
              setQuantity((current) =>
                Math.min(maximum, Math.max(minimum, Math.floor(current) + 1))
              )
            }
          >
            +
          </button>
        </div>
        <button
          className="button"
          disabled={
            !ready ||
            pending ||
            !available ||
            !Number.isSafeInteger(quantity) ||
            quantity < minimum ||
            quantity > maximum
          }
          onClick={() => void add(product.id, selectedId, quantity)}
          aria-busy={pending}
        >
          {pending && <Spinner />}
          {!selectedId && product.requiresSelection
            ? 'Select an option'
            : !available
              ? 'Out of stock'
              : pending
                ? 'Updating bag…'
                : 'Add to bag'}
        </button>
        <WishlistButton product={product} large />
      </div>
    </div>
  )
}

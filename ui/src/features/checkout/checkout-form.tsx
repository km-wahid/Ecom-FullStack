import { useRouter } from '@/routing/navigation'
import { mapCart } from '@/features/cart/cart.mapping'
import { LoadingSkeleton } from '@/components/ui/loading'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from '@/components/ui/link'
import { AnalyticsView } from '@/lib/analytics/provider'
import { useShopping } from '../cart/shopping-provider'
import {
  validateCheckout,
  canonicalPhone,
  type CheckoutDetails,
  type CheckoutErrors,
} from './checkout.validation'
import { checkoutStore as store, type CheckoutDraft as Draft } from './checkout.store'
import { CheckoutLocationFields } from './checkout-location'
import { reviewFingerprint } from './checkout.review'
import { api, ApiError } from '@/lib/api/client'
import type { Address, CheckoutQuote, PlaceOrderInput } from '@/lib/api/contracts'
import { ActionStatus, LoadStatus, useAction, useResource } from '@/components/forms/remote'
import { formatMoney } from '@/lib/format/money'
import styles from './checkout.module.css'
export function CheckoutForm() {
  const router = useRouter()
  const paymentMethods = useResource('get_checkout_payment_methods')
  const orderAction = useAction()
  const [methodId, setMethodId] = useState<number>()
  const [uncertain, setUncertain] = useState(false)
  const submitting = useRef(false)
  const { cart, ready, user, refresh, clearCart } = useShopping(),
    saved = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)
  const [selection, setSelection] = useState<{ userId: number; address: Address } | null>(null)
  const selected = selection?.userId === user?.id ? selection?.address : undefined
  const profile = { name: user?.fullName, phone: user?.phone, email: user?.email }
  const details = {
    ...saved.value,
    name: selected?.recipientName ?? (profile.name || saved.value.name),
    phone: selected?.phone ?? (profile.phone || saved.value.phone),
    email: profile.email || saved.value.email,
    address: selected?.addressLine ?? saved.value.address,
    landmark: selected ? (selected.landmark ?? '') : (saved.value.landmark ?? ''),
    areaId: selected ? String(selected.areaId) : saved.value.areaId,
    savedAddressId: selected?.id,
  }
  const [addingPhone, setAddingPhone] = useState(false)
  const action = useAction(),
    [errors, setErrors] = useState<CheckoutErrors>({}),
    [review, setReview] = useState<{
      quote: CheckoutQuote
      fingerprint: string
      areaLabel: string
    } | null>(null),
    [editing, setEditing] = useState(true)
  const formRef = useRef<HTMLFormElement>(null),
    reviewRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    void refresh()
  }, [refresh])
  const fingerprint = reviewFingerprint(cart, details, user?.id ?? null)
  const validReview = !editing && review?.fingerprint === fingerprint ? review : null
  useEffect(() => {
    if (validReview) reviewRef.current?.focus()
  }, [validReview])
  function update(key: keyof Draft, value: string) {
    store.update((s) => ({
      ...s,
      [key]: value,
      ...(key === 'divisionId' ? { districtId: '', areaId: '' } : {}),
      ...(key === 'districtId' ? { areaId: '' } : {}),
    }))
    setReview(null)
    setEditing(true)
    setErrors({})
  }
  function field(key: keyof CheckoutDetails, label: string, type = 'text', autoComplete?: string) {
    const error = errors[key] ?? action.fields[key]
    const props = {
      'id': `checkout-${key}`,
      'name': key,
      autoComplete,
      'value': details[key] ?? '',
      'maxLength':
        key === 'address'
          ? 1000
          : key === 'instructions'
            ? 500
            : key === 'landmark'
              ? 250
              : key === 'email'
                ? 254
                : 120,
      'required': key === 'name' || key === 'phone' || key === 'address',
      'aria-labelledby': `checkout-${key}-label`,
      'aria-invalid': !!error,
      'aria-describedby': error ? `${key}-error` : undefined,
    }
    return (
      <label className="field" htmlFor={props.id}>
        <span>
          <span id={props['aria-labelledby']}>{label}</span>
          {props.required && (
            <span className="required-mark" aria-hidden="true">
              *
            </span>
          )}
        </span>
        {key === 'address' || key === 'instructions' ? (
          <textarea
            {...props}
            rows={key === 'address' ? 4 : 3}
            onChange={(event) => update(key, event.target.value)}
          />
        ) : (
          <input
            {...props}
            type={type}
            readOnly={key === 'name' || key === 'phone' || key === 'email' ? !!profile[key] : false}
            onChange={(event) => update(key, event.target.value)}
          />
        )}
        {error && (
          <span className="field-error" id={`${key}-error`}>
            {error}
          </span>
        )}
      </label>
    )
  }
  async function placeOrder() {
    if (submitting.current || !cart || !validReview) return
    const method = paymentMethods.data?.data.methods.find((item) => item.id === selectedMethodId)
    if (!method) return
    submitting.current = true
    try {
      await orderAction.run(async () => {
        const payload: Omit<PlaceOrderInput, 'idempotencyKey'> = {
          items: validReview.quote.items.map(({ variantId, quantity }) => ({
            variantId,
            quantity,
          })),
          contact: {
            name: details.name.trim(),
            phone: canonicalPhone(details.phone),
            ...(details.alternatePhone?.trim()
              ? { alternatePhone: canonicalPhone(details.alternatePhone) }
              : {}),
            ...(details.email.trim() ? { email: details.email.trim() } : {}),
          },
          ...(selected ? { addressId: selected.id } : {}),
          shipping: {
            areaId: Number(details.areaId),
            addressLine: details.address.trim(),
            ...(details.landmark.trim() ? { landmark: details.landmark.trim() } : {}),
            ...(details.instructions.trim() ? { instructions: details.instructions.trim() } : {}),
          },
          deliveryZoneId: validReview.quote.zoneId,
          paymentMethodId: method.id,
        }
        const serialized = new TextEncoder().encode(JSON.stringify([user?.id ?? null, payload]))
        const digest = await crypto.subtle.digest('SHA-256', serialized)
        const fingerprint = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, '0')
        ).join('')
        const pending = sessionStorage.getItem('chinashop-order-attempt')
        const [previousFingerprint, previousKey] = pending?.split(':') ?? []
        if (pending && fingerprint !== previousFingerprint)
          throw new ApiError(
            409,
            'An earlier order may have been placed. Restore its checkout details before retrying.'
          )
        const idempotencyKey = previousKey || crypto.randomUUID()
        sessionStorage.setItem('chinashop-order-attempt', fingerprint + ':' + idempotencyKey)
        const result = await api('post_orders', { body: { ...payload, idempotencyKey } }).catch(
          (error: unknown) => {
            if (
              error instanceof ApiError &&
              [400, 401, 403, 404, 409, 422].includes(error.status)
            ) {
              // A replay after an uncertain attempt still needs the original key.
              if (!pending) sessionStorage.removeItem('chinashop-order-attempt')
              if (error.status === 409 && !pending) {
                setReview(null)
                setSelection(null)
                setEditing(true)
                void refresh()
              }
            }
            setUncertain(sessionStorage.getItem('chinashop-order-attempt') !== null)
            throw error
          }
        )
        const { order, accessCredential } = result.data
        if (accessCredential)
          sessionStorage.setItem('chinashop-order:' + order.publicId, accessCredential)
        sessionStorage.removeItem('chinashop-order-attempt')
        await clearCart()
        router.replace('/orders/' + order.publicId + '?placed=1')
      })
    } finally {
      submitting.current = false
    }
  }
  const methods = paymentMethods.data?.data.methods ?? []
  const selectedMethodId = methodId ?? methods[0]?.id

  if (!ready || !saved.ready)
    return <LoadingSkeleton label="Preparing your checkout…" kind="form" />
  if (!cart)
    return (
      <p>
        The bag could not be loaded. <Link href="/cart">Return to your bag</Link>
      </p>
    )
  if (!cart.items.length)
    return (
      <div className="empty-state">
        <h2>Your bag is waiting for a good find.</h2>
        <p>Add something to your bag before continuing to checkout.</p>
        <Link className="button" href="/shop">
          Explore the collection
        </Link>
      </div>
    )
  if (!cart.canCheckout)
    return (
      <div className="empty-state">
        <h2>Your bag needs a quick update.</h2>
        <p>Update unavailable items or quantities before continuing.</p>
        <Link className="button" href="/cart">
          Return to your bag
        </Link>
      </div>
    )
  return (
    <div className={styles.checkout}>
      <section className={styles.details}>
        <AnalyticsView
          event={{
            name: 'begin_checkout',
            items: cart.items.map((l) => ({
              id: String(l.productId),
              name: l.productName,
              pricePoisha: Number(l.unitPrice),
              quantity: l.quantity,
            })),
          }}
        />
        {!validReview && <ActionStatus action={orderAction} pendingLabel="Placing your order…" />}
        {validReview ? (
          <section className="form-stack">
            <h2 ref={reviewRef} tabIndex={-1}>
              Review your details
            </h2>
            <p>
              {details.name} · {canonicalPhone(details.phone)}
            </p>
            {details.email && <p>{details.email}</p>}
            {details.alternatePhone && (
              <p>Alternate phone: {canonicalPhone(details.alternatePhone)}</p>
            )}
            <p>{details.address}</p>
            {details.landmark && <p>Landmark: {details.landmark}</p>}
            <p>{validReview.areaLabel}</p>
            <p>{details.instructions}</p>
            <p>
              {uncertain
                ? 'We couldn’t confirm your order. Retry order placement to check the result.'
                : 'This quote does not reserve stock.'}
            </p>
            <LoadStatus {...paymentMethods} />
            {methods.length > 0 ? (
              <label className="field">
                Payment method
                <select
                  value={selectedMethodId}
                  disabled={orderAction.busy || uncertain}
                  onChange={(event) => setMethodId(Number(event.target.value))}
                >
                  {methods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              paymentMethods.data && <p>Cash on delivery is currently unavailable.</p>
            )}
            <button
              className="button quiet-action"
              disabled={orderAction.busy || uncertain}
              onClick={() => setEditing(true)}
            >
              Edit your details
            </button>
          </section>
        ) : (
          <form
            ref={formRef}
            noValidate
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault()
              void action.run(async () => {
                const validation = validateCheckout(details)
                if (selected) {
                  delete validation.name
                  delete validation.address
                }
                setErrors(validation)
                if (Object.keys(validation).length) {
                  requestAnimationFrame(() =>
                    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
                  )
                  throw new ApiError(422, 'Please check the highlighted fields below.')
                }
                if (!selected && (!details.divisionId || !details.districtId || !details.areaId))
                  throw new ApiError(422, 'Choose your division, district and thana or upazila.')
                const bag = mapCart((await api('get_cart')).data.cart)
                if (!bag.canCheckout || JSON.stringify(bag.items) !== JSON.stringify(cart.items)) {
                  await refresh()
                  throw new ApiError(
                    409,
                    'Your bag changed. Please review the updated items and request a new quote.'
                  )
                }
                const [quote, delivery] = await Promise.all([
                  api('post_checkout_quote', {
                    body: selected
                      ? { addressId: selected.id }
                      : { areaId: Number(details.areaId) },
                  }),
                  api('get_delivery_options', {
                    query: new URLSearchParams({ areaId: details.areaId }),
                  }),
                ])
                if (
                  !delivery.data.zone.codAvailable ||
                  delivery.data.zone.id !== quote.data.quote.zoneId
                )
                  throw new ApiError(
                    422,
                    'Cash on delivery is unavailable for the selected location.'
                  )
                const path = delivery.data.areaPath
                if (
                  !selected &&
                  (!path.some(
                    (area) => area.kind === 'division' && String(area.id) === details.divisionId
                  ) ||
                    !path.some(
                      (area) => area.kind === 'district' && String(area.id) === details.districtId
                    ))
                ) {
                  throw new ApiError(
                    422,
                    'Choose a thana or upazila within your selected district.'
                  )
                }
                setReview({
                  quote: quote.data.quote,
                  areaLabel: path.map((area) => area.name).join(' / '),
                  fingerprint,
                })
                setEditing(false)
              })
            }}
          >
            <h2>Your details</h2>
            {user && (
              <SavedAddressChoice
                key={user.id}
                address={selected}
                onSelect={(address) => {
                  setSelection(address ? { userId: user.id, address } : null)
                  setReview(null)
                  setErrors({})
                }}
              />
            )}
            {selected ? (
              <p>
                {selected.recipientName} · {selected.phone}
              </p>
            ) : (
              <>
                {field('name', 'Full name', 'text', 'name')}
                {field('phone', 'Mobile number', 'tel', 'tel')}
              </>
            )}
            {field('email', 'Email address (optional)', 'email', 'email')}
            {addingPhone || details.alternatePhone ? (
              <>
                {field('alternatePhone', 'Alternate mobile number (optional)', 'tel')}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    update('alternatePhone', '')
                    setAddingPhone(false)
                  }}
                >
                  Remove alternate phone
                </button>
              </>
            ) : (
              <button type="button" className="text-button" onClick={() => setAddingPhone(true)}>
                Add another phone number
              </button>
            )}
            <h2 className={styles.deliveryHeading}>Delivery address</h2>
            {selected ? (
              <p>
                {selected.addressLine}, {selected.area.name}
                {selected.landmark ? ` · ${selected.landmark}` : ''}
              </p>
            ) : (
              <>
                <CheckoutLocationFields location={details} onChange={update} />
                {field('address', 'Full delivery address', 'text', 'street-address')}
                {field('landmark', 'Landmark (optional)')}
              </>
            )}
            {field('instructions', 'Delivery note (optional)')}
            <ActionStatus action={action} pendingLabel="Preparing your order review…" />
            <p className="small muted">
              Details stay in this browser tab’s session. Contact details are not sent to the quote
              endpoint. No payment is collected.
            </p>
            <div className="actions">
              <Link href="/cart">Back to your bag</Link>
              <button className="button quiet-action" disabled={action.busy}>
                Review order
              </button>
            </div>
          </form>
        )}
      </section>
      <aside className={`${styles.orderSummary} form-stack`} aria-label="Order summary">
        <h2>Order summary</h2>
        {cart.items.map((line) => (
          <div key={line.id}>
            <p>
              {line.productName} × {line.quantity}
            </p>
            <strong>{formatMoney(line.lineTotal)}</strong>
          </div>
        ))}
        <p>Items subtotal: {formatMoney(validReview?.quote.subtotal ?? cart.subtotal)}</p>
        {validReview ? (
          <>
            <p>Delivery: {formatMoney(validReview.quote.deliveryFee)}</p>
            <p>Tax: {formatMoney(validReview.quote.tax)}</p>
            {validReview.quote.includedTax !== '0' && (
              <p>Included tax: {formatMoney(validReview.quote.includedTax)}</p>
            )}
            <p>Discount: {formatMoney(validReview.quote.discount)}</p>
            <strong className={styles.payable}>
              Total due on delivery: {formatMoney(validReview.quote.total)}
            </strong>
            <button
              className="button purchase-action"
              aria-busy={orderAction.busy}
              disabled={!selectedMethodId || orderAction.busy || orderAction.retrySeconds > 0}
              onClick={() => void placeOrder()}
            >
              {orderAction.busy
                ? 'Placing your order…'
                : uncertain
                  ? 'Retry order placement'
                  : 'Place COD order'}
            </button>
            <ActionStatus action={orderAction} pendingLabel="Placing your order…" />
            <p className="small muted">
              Quoted {new Date(validReview.quote.quotedAt).toLocaleString('en-BD')}. Prices and
              stock are checked again when you place the order.
            </p>
          </>
        ) : (
          <p>Choose delivery details to calculate delivery, tax and total.</p>
        )}
        <Link href="/cart">Edit shopping bag</Link>
      </aside>
    </div>
  )
}

function SavedAddressChoice({
  address,
  onSelect,
}: {
  address?: Address
  onSelect: (address?: Address) => void
}) {
  const addresses = useResource('get_account_addresses')
  const choices = addresses.data?.data.addresses ?? []
  if (!choices.length) return null
  return (
    <label className="field">
      Delivery address
      <select
        value={address?.id ?? ''}
        onChange={(event) =>
          onSelect(choices.find((item) => String(item.id) === event.target.value))
        }
      >
        <option value="">Enter a different address</option>
        {choices.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
            {item.isDefault ? ' (default)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}

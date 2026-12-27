import { useShopping } from '@/features/cart/shopping-provider'
import { Icon } from '@/components/ui/icon'
import Link from '@/components/ui/link'
import { ActionStatus, Field, LoadStatus, useAction, useResource } from '@/components/forms/remote'
import { formatMoney } from '@/lib/format/money'
import { api } from '@/lib/api/client'
import { orderDate, OrderStatus, OrderTimeline } from './order-status'
import styles from './orders.module.css'
import { notFound } from '@/routing/navigation'

const paymentLabels: Record<string, string> = {
  pending: 'Awaiting payment',
  submitted: 'Awaiting verification',
  verified: 'Verified',
  rejected: 'Verification declined',
  failed: 'Payment failed',
  refund_pending: 'Refund pending',
  refunded: 'Refunded',
  partially_refunded: 'Partially refunded',
  unpaid: 'Unpaid',
  collected: 'Collected',
}

function OrderDetails({
  publicId,
  placed,
  token,
}: {
  publicId: string
  placed: boolean
  token?: string
}) {
  const resource = useResource(
    'get_orders_publicId',
    { publicId },
    undefined,
    undefined,
    token || undefined
  )
  const order = resource.data?.data.order
  const cancel = useAction()
  const copy = useAction()
  return (
    <section className="container section form-stack">
      <h1>{placed && order ? 'Order placed' : 'Track your order'}</h1>
      <LoadStatus {...resource} />
      {order ? (
        <article className="panel form-stack">
          <h2 className={styles.reference}>{order.orderNo}</h2>
          <div className="actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() =>
                void copy.run(async () => {
                  await navigator.clipboard.writeText(order.orderNo)
                  copy.setMessage('Order ID copied.')
                })
              }
            >
              Copy order ID
            </button>
            {token && (
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  void copy.run(async () => {
                    await navigator.clipboard.writeText(token)
                    copy.setMessage('Private order credential copied.')
                  })
                }
              >
                Copy private order credential
              </button>
            )}
            {!token && (
              <button
                type="button"
                className="text-button"
                onClick={() => void resource.reload()}
                disabled={resource.loading}
              >
                Refresh status
              </button>
            )}
          </div>
          <ActionStatus action={copy} />
          <p>
            <OrderStatus status={order.status} /> · {orderDate(order.placedAt)}
          </p>
          <p>
            Payment: {order.paymentMethodKind === 'manual' ? 'Advance payment' : 'Cash on delivery'}
          </p>
          {order.paymentMethodKind === 'manual' && (
            <p>Payment status: {paymentLabels[order.paymentStatus] ?? 'Status unavailable'}</p>
          )}
          <p>
            Delivery: {order.delivery.minDays}–{order.delivery.maxDays} days
          </p>
          <section className={styles.address} aria-label="Delivery address">
            <h3>Delivery address</h3>
            <p>{order.shipping.addressLine}</p>
            {order.shipping.landmark && <p>Landmark: {order.shipping.landmark}</p>}
            {order.shipping.areaPath.length > 0 && (
              <p>{order.shipping.areaPath.map((area) => area.name).join(', ')}</p>
            )}
            {order.shipping.instructions && <p>{order.shipping.instructions}</p>}
          </section>
          <ul>
            {order.items.map((item) => (
              <li key={item.id} className={styles.line}>
                <span>
                  {item.productName} × {item.quantity} at {formatMoney(item.unitPrice)}
                </span>
                <strong>{formatMoney(item.lineTotal)}</strong>
              </li>
            ))}
          </ul>
          <p>Delivery fee: {formatMoney(order.deliveryFee)}</p>
          <p>
            <strong>Total: {formatMoney(order.total)}</strong>
          </p>
          {!token && (
            <>
              <h3>Order progress</h3>
              <OrderTimeline history={order.history} status={order.status} />
            </>
          )}
          {(order.canCancel ?? order.status === 'pending_confirmation') && (
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
                if (!window.confirm('Cancel this order?')) return
                void cancel.run(async () => {
                  await api('post_orders_publicId_cancel', {
                    params: { publicId },
                    body: { reason },
                    orderToken: token || undefined,
                  })
                  await resource.reload()
                  cancel.setMessage('Your order was cancelled.')
                })
              }}
            >
              <Field name="reason" label="Cancellation reason" required maxLength={1000} />
              <button
                className="button button-danger"
                disabled={cancel.busy || cancel.retrySeconds > 0}
              >
                Cancel order
              </button>
            </form>
          )}
          <ActionStatus action={cancel} />
        </article>
      ) : null}
      <Link href="/shop" className={`button quiet-action ${styles.continueShopping}`}>
        Continue shopping
        <Icon name="arrow" size={18} />
      </Link>
    </section>
  )
}

function Tracking({ publicId, placed }: { publicId: string; placed: boolean }) {
  const { user, ready } = useShopping()
  const token = placed
    ? (sessionStorage.getItem('chinashop-order:' + publicId) ?? undefined)
    : undefined
  if (!ready)
    return (
      <p className="container section" role="status">
        Loading your order…
      </p>
    )
  if (!user && !token)
    return (
      <section className="container section">
        <Link href="/login?next=%2Ftrack-order">Sign in to track your order</Link>
      </section>
    )
  return <OrderDetails publicId={publicId} placed={placed} token={token} />
}

export async function loadPage({
  params,
  searchParams,
}: {
  params: Record<string, string>
  searchParams: Record<string, string | string[]>
}) {
  if (!/^[a-f0-9-]{36}$/i.test(params.publicId)) notFound()
  return <Tracking publicId={params.publicId} placed={searchParams.placed === '1'} />
}

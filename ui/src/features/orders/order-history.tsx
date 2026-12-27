import { api } from '@/lib/api/client'
import Link from '@/components/ui/link'
import {
  ActionStatus,
  Field,
  LoadStatus,
  text,
  useAction,
  useResource,
} from '@/components/forms/remote'
import { formatMoney } from '@/lib/format/money'
import { useShopping } from '@/features/cart/shopping-provider'
import { OrderStatus } from './order-status'
import { useRouter, useSearchParams } from '@/routing/navigation'

function History() {
  const page = Math.max(1, Math.min(100000, Math.floor(Number(useSearchParams().get('page'))) || 1))
  const resource = useResource(
    'get_account_orders',
    undefined,
    new URLSearchParams({ page: String(page) }).toString()
  )
  const data = resource.data
  const { user } = useShopping()
  const action = useAction()
  const router = useRouter()
  return (
    <>
      <LoadStatus {...resource} />
      <details className="panel">
        <summary>Claim a guest order</summary>
        {user?.phoneVerifiedAt || user?.emailVerifiedAt ? (
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              void action.run(async () => {
                const {
                  data: { order },
                } = await api('post_account_orders_claim', {
                  body: {
                    orderId: text(data, 'orderId'),
                    accessCredential: text(data, 'accessCredential'),
                  },
                })
                router.push('/orders/' + order.publicId)
              })
            }}
          >
            <p>
              Enter the order reference and private access credential saved when you checked out.
            </p>
            <Field name="orderId" label="Order reference" required maxLength={50} />
            <Field
              name="accessCredential"
              type="password"
              label="Private order credential"
              required
              minLength={64}
              maxLength={64}
            />
            <ActionStatus action={action} />
            <button className="button" disabled={action.busy || action.retrySeconds > 0}>
              Claim order
            </button>
          </form>
        ) : (
          <p>
            Verify your mobile number or email in <Link href="/account">your account</Link> before
            claiming a guest order.
          </p>
        )}
      </details>
      {data &&
        (data.data.length ? (
          <ul className="form-stack">
            {data.data.map((order) => (
              <li key={order.publicId} className="panel">
                <Link className="order-link" href={'/orders/' + order.publicId}>
                  {order.orderNo}
                </Link>
                <p>
                  <OrderStatus status={order.status} /> · {formatMoney(order.total)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>You have no orders yet.</p>
        ))}
      <nav className="actions" aria-label="Order pages">
        {page > 1 && (
          <Link className="button button-secondary" href={'?page=' + (page - 1)}>
            Previous
          </Link>
        )}
        {data && page < data.metadata.lastPage && (
          <Link className="button button-secondary" href={'?page=' + (page + 1)}>
            Next
          </Link>
        )}
      </nav>
    </>
  )
}

export default function OrderHistory() {
  const { user, ready } = useShopping()
  return (
    <section className="container section form-stack">
      <h1>Your orders</h1>
      <Link href="/track-order">Track order</Link>
      {!ready ? (
        <p role="status">Loading your account…</p>
      ) : user ? (
        <History />
      ) : (
        <Link href="/login">Sign in to view your orders</Link>
      )}
    </section>
  )
}

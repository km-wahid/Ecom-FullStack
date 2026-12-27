import Link from '@/components/ui/link'
import { ActionStatus, Field, useAction } from '@/components/forms/remote'
import { useShopping } from '@/features/cart/shopping-provider'
import { useRouter } from '@/routing/navigation'
import { api } from '@/lib/api/client'

export default function TrackOrder() {
  const { user, ready } = useShopping()
  const router = useRouter()
  const action = useAction()

  if (!ready)
    return (
      <p className="container section" role="status">
        Checking your session…
      </p>
    )
  if (!user)
    return (
      <section className="container section">
        <Link href="/login?next=%2Ftrack-order">Sign in to track your order</Link>
      </section>
    )

  return (
    <section className="container section form-stack">
      <h1>Track order</h1>
      <form
        className="panel form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          void action.run(async () => {
            const result = await api('post_account_orders_track', {
              body: {
                orderId: String(data.get('orderId') ?? '').trim(),
                phone: String(data.get('phone') ?? '').trim(),
              },
            })
            router.push('/orders/' + result.data.order.publicId)
          })
        }}
      >
        <Field
          name="orderId"
          label="Order ID (TXID)"
          required
          maxLength={40}
          error={action.fields.orderId}
        />
        <Field
          name="phone"
          label="Order phone number"
          type="tel"
          defaultValue={user.phone ?? ''}
          autoComplete="tel"
          required
          maxLength={40}
          error={action.fields.phone}
        />
        <ActionStatus action={action} pendingLabel="Checking your order…" />
        <button className="button" disabled={action.busy || action.retrySeconds > 0}>
          Track order
        </button>
      </form>
    </section>
  )
}

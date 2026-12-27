import { useState } from 'react'
import Link from '@/components/ui/link'
import { ActionStatus, Field, LoadStatus, useAction, useResource } from '@/components/forms/remote'
import { canUse } from './permissions'
import { AdminAccess, useAdmin } from './session'
import { api } from '@/lib/api/client'
import { formatMoney } from '@/lib/format/money'
import { notFound } from '@/routing/navigation'
import { OrderStatus, orderDate } from '../orders/order-status'
import styles from '../orders/orders.module.css'
import type { AdminOrderDetail, AdminOrderStatusInput } from '@/lib/api/contracts'

type Status = AdminOrderStatusInput['status']
const choices: Partial<Record<AdminOrderDetail['status'], Status[]>> = {
  pending_confirmation: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  processing: ['shipping', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
}

function StatusForm({ order, reload }: { order: AdminOrderDetail; reload: () => Promise<void> }) {
  const [status, setStatus] = useState<Status | ''>('')
  const action = useAction()
  const { admin } = useAdmin()
  const statuses = (choices[order.status] ?? []).filter((next) => {
    if (next === 'confirmed') return canUse(admin, 'post_admin_orders_id_confirm')
    if (next === 'cancelled') return canUse(admin, 'post_admin_orders_id_cancel')
    return canUse(admin, 'patch_admin_orders_id_status')
  })
  return (
    <>
      {statuses.length > 0 && (
        <form
          className="form-stack"
          onSubmit={(event) => {
            event.preventDefault()
            if (!status || !statuses.includes(status)) return
            const note = String(new FormData(event.currentTarget).get('note') ?? '').trim()
            if (
              status === 'cancelled' &&
              !window.confirm('Cancel this order and restore its units to inventory?')
            )
              return
            void action.run(async () => {
              if (status === 'confirmed' && !canUse(admin, 'patch_admin_orders_id_status'))
                await api('post_admin_orders_id_confirm', { params: { id: order.id } })
              else if (status === 'cancelled' && !canUse(admin, 'patch_admin_orders_id_status'))
                await api('post_admin_orders_id_cancel', {
                  params: { id: order.id },
                  body: { note },
                })
              else
                await api('patch_admin_orders_id_status', {
                  params: { id: order.id },
                  body: { status, ...(note ? { note } : {}) },
                })
              setStatus('')
              await reload()
              action.setMessage('Order status updated.')
            })
          }}
        >
          <label className="field">
            Update order status
            <select
              required
              value={status}
              onChange={(event) => {
                const next = statuses.find((value) => value === event.target.value)
                setStatus(next ?? '')
              }}
            >
              <option value="">Select a status</option>
              {statuses.map((next) => (
                <option key={next} value={next}>
                  {next[0].toUpperCase() + next.slice(1)}
                </option>
              ))}
            </select>
          </label>
          {status && (status !== 'confirmed' || canUse(admin, 'patch_admin_orders_id_status')) && (
            <Field
              name="note"
              label={status === 'cancelled' ? 'Cancellation reason' : 'Staff note (optional)'}
              required={status === 'cancelled'}
              maxLength={1000}
            />
          )}
          <button className="button" disabled={!status || action.busy || action.retrySeconds > 0}>
            Save status
          </button>
        </form>
      )}
      <ActionStatus action={action} />
    </>
  )
}

function Detail({ id }: { id: number }) {
  const resource = useResource('get_admin_orders_id', { id })
  const order = resource.data?.data.order
  return (
    <>
      <LoadStatus {...resource} />
      {order && (
        <>
          <section className="panel form-stack">
            <h2 className={styles.reference}>{order.orderNo}</h2>
            <p>
              <OrderStatus status={order.status} />
            </p>
            <p>
              Placed {orderDate(order.placedAt)} · Updated {orderDate(order.updatedAt)}
            </p>
            <StatusForm order={order} reload={resource.reload} />
          </section>
          <div className="link-grid">
            <section className="panel form-stack">
              <h2>Customer</h2>
              <p>{order.contact.name}</p>
              <p>{order.contact.phone}</p>
              {order.contact.alternatePhone && (
                <p>Alternate phone: {order.contact.alternatePhone}</p>
              )}
              {order.contact.email && <p>{order.contact.email}</p>}
              <h3>Delivery address</h3>
              <p>{order.shipping.addressLine}</p>
              <p>{order.shipping.areaPath.map((area) => area.name).join(', ')}</p>
              {order.shipping.postalCode && <p>Postal code {order.shipping.postalCode}</p>}
              {order.shipping.instructions && <p>{order.shipping.instructions}</p>}
            </section>
            <section className="panel form-stack">
              <h2>Order items</h2>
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
              <p>Items subtotal {formatMoney(order.subtotal)}</p>
              <p>
                Delivery {formatMoney(order.deliveryFee)} · Tax {formatMoney(order.tax)}
              </p>
              <strong>Total {formatMoney(order.total)}</strong>
            </section>
          </div>
          <section className="panel form-stack">
            <h2>Status history</h2>
            <ol className={styles.timeline}>
              {order.history.map((entry) => (
                <li key={entry.id}>
                  <OrderStatus status={entry.toStatus} />
                  <time dateTime={entry.createdAt ?? undefined}>{orderDate(entry.createdAt)}</time>
                  {entry.actorAdminId && <p>Admin #{entry.actorAdminId}</p>}
                  {entry.note && <p>{entry.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </>
  )
}

export async function loadPage({ params }: { params: Record<string, string> }) {
  const id = Number(params.id)
  if (!/^[1-9]\d*$/.test(params.id) || id > 2147483647) notFound()
  return (
    <section className="container section form-stack">
      <h1>Order details</h1>
      <Link href="/admin/orders">Back to orders</Link>
      <AdminAccess operation="get_admin_orders_id">
        <Detail id={id} />
      </AdminAccess>
    </section>
  )
}

import { useState } from 'react'
import Link from '@/components/ui/link'
import { Field, LoadStatus, useResource } from '@/components/forms/remote'
import { AdminAccess } from './session'
import { formatMoney } from '@/lib/format/money'
import { OrderStatus, orderDate } from '../orders/order-status'
import styles from '../orders/orders.module.css'

function OrderList() {
  const [filters, setFilters] = useState('')
  const [page, setPage] = useState(1)
  const query = new URLSearchParams(filters)
  query.set('page', String(page))
  const resource = useResource('get_admin_orders', undefined, query.toString())
  return (
    <>
      <form
        className={styles.filters}
        onSubmit={(event) => {
          event.preventDefault()
          const values = new URLSearchParams()
          new FormData(event.currentTarget).forEach((value, name) => {
            if (typeof value === 'string' && value.trim()) values.set(name, value.trim())
          })
          setPage(1)
          setFilters(values.toString())
        }}
      >
        <Field name="q" label="Order ID, customer or phone" maxLength={100} />
        <label className="field">
          Status
          <select name="status">
            <option value="">All statuses</option>
            <option value="pending_confirmation">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipping</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <Field name="from" label="From date" type="date" />
        <Field name="to" label="To date" type="date" />
        <button className="button">Search orders</button>
      </form>
      <LoadStatus {...resource} />
      {resource.data &&
        (resource.data.data.length ? (
          <ul className="form-stack">
            {resource.data.data.map((order) => (
              <li className="panel form-stack" key={order.id}>
                <div className={styles.line}>
                  <Link className={styles.reference} href={'/admin/orders/' + order.id}>
                    {order.orderNo}
                  </Link>
                  <OrderStatus status={order.status} />
                </div>
                <p>
                  {order.contact.name} · {order.contact.phone}
                </p>
                <p>
                  {orderDate(order.placedAt)} · {formatMoney(order.total)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No orders match these filters.</p>
        ))}
      <div className="actions">
        {page > 1 && (
          <button type="button" onClick={() => setPage(page - 1)}>
            Previous
          </button>
        )}
        {resource.data && page < resource.data.metadata.lastPage && (
          <button type="button" onClick={() => setPage(page + 1)}>
            Next
          </button>
        )}
      </div>
    </>
  )
}

export default function OrdersAdmin() {
  return (
    <section className="container section form-stack">
      <h1>Order management</h1>
      <AdminAccess operation="get_admin_orders">
        <OrderList />
      </AdminAccess>
    </section>
  )
}

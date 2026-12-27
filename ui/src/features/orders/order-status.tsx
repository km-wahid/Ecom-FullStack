import styles from './orders.module.css'

const labels: Record<string, string> = {
  pending_confirmation: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Confirmed',
  shipped: 'Shipping',
  delivered: 'Delivered',
  delivery_failed: 'Cancelled',
  cancelled: 'Cancelled',
}

export function orderStatusLabel(status: string) {
  return labels[status] ?? status
}

export function OrderStatus({ status }: { status: string }) {
  return (
    <span className={styles.badge} data-status={status}>
      {orderStatusLabel(status)}
    </span>
  )
}

export function orderDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat('en-BD', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Dhaka',
      }).format(new Date(value))
    : '—'
}

const progressStatuses = ['pending_confirmation', 'confirmed', 'shipped', 'delivered']
const stages = progressStatuses.map(orderStatusLabel)

export function OrderTimeline({
  history,
  status,
}: {
  history: { fromStatus: string | null; toStatus: string; createdAt: string | null }[]
  status: string
}) {
  const current = orderStatusLabel(status)
  const currentIndex = stages.indexOf(current)
  const entries = new Map<string, (typeof history)[number]>()
  for (const entry of history) {
    const label = orderStatusLabel(entry.toStatus)
    if (!entries.has(label)) entries.set(label, entry)
  }
  const steps =
    current === 'Cancelled' ? [...stages.filter((stage) => entries.has(stage)), current] : stages
  return (
    <ol className={styles.timeline} aria-label="Order delivery progress">
      {steps.map((label, index) => {
        const entry = entries.get(label)
        const state =
          label === current ? 'current' : entry || index < currentIndex ? 'completed' : 'upcoming'
        return (
          <li
            key={label}
            data-stage={state}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {state === 'upcoming' ? (
              <strong>{label}</strong>
            ) : (
              <OrderStatus
                status={entry?.toStatus ?? (label === current ? status : progressStatuses[index])}
              />
            )}
            <small>
              {state === 'current' ? 'Current' : state === 'completed' ? 'Completed' : 'Upcoming'}
            </small>
            {entry?.createdAt && (
              <time dateTime={entry.createdAt}>{orderDate(entry.createdAt)}</time>
            )}
          </li>
        )
      })}
    </ol>
  )
}

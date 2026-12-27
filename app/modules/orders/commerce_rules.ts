import { readDate } from '../../helpers/database_values.js'
import { createHash, createHmac } from 'node:crypto'
import AppException from '#exceptions/app_exception'

export const defaultReservationPolicy = { codHours: 24, advanceHours: 2, submittedHours: 24 }
export type ReservationPolicy = typeof defaultReservationPolicy
export type Actor =
  | { type: 'admin'; id: number }
  | { type: 'customer'; id: number }
  | { type: 'system'; action: string }

export function actorColumns(actor: Actor) {
  return {
    actor_type: actor.type,
    actor_admin_id: actor.type === 'admin' ? actor.id : null,
    actor_user_id: actor.type === 'customer' ? actor.id : null,
    system_action: actor.type === 'system' ? actor.action : null,
  }
}

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export function identityHash(value: string, secret: string) {
  return createHmac('sha256', secret).update(value).digest('hex')
}

export function linePrice(price: string, quantity: number, rateBps: number, inclusive: boolean) {
  const subtotal = BigInt(price) * BigInt(quantity)
  const divisor = inclusive ? 10000n + BigInt(rateBps) : 10000n
  const tax = (subtotal * BigInt(rateBps) + divisor / 2n) / divisor
  // Inclusive tax is disclosed separately; only exclusive tax is added to the total.
  return {
    subtotal,
    tax: inclusive ? 0n : tax,
    includedTax: inclusive ? tax : 0n,
    total: inclusive ? subtotal : subtotal + tax,
  }
}

export function requireLiveHold(expiresAt: Date | string, now: Date) {
  if (readDate(expiresAt).getTime() <= now.getTime()) {
    throw new AppException('RESERVATION_EXPIRED', 'The stock reservation has expired')
  }
}

export function requireStock(stock: number, reserved: number, quantity: number) {
  if (quantity > stock - reserved) {
    throw new AppException('INSUFFICIENT_STOCK', 'The requested quantity is unavailable')
  }
}

export function requireRefundLimit(received: string, refunded: string, amount: string) {
  if (BigInt(amount) <= 0n || BigInt(refunded) + BigInt(amount) > BigInt(received)) {
    throw new AppException('REFUND_LIMIT', 'The refund exceeds the received amount')
  }
}

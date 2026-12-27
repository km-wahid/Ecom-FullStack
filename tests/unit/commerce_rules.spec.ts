import { test } from '@japa/runner'
import {
  actorColumns,
  linePrice,
  requireLiveHold,
  requireRefundLimit,
  requireStock,
} from '../../app/modules/orders/commerce_rules.js'
import {
  checkoutValidator,
  paymentSubmissionValidator,
  reservationPolicyValidator,
} from '#validators/commerce'
import AppException from '#exceptions/app_exception'

test('money calculation preserves integer precision and rounds exclusive tax half up', ({
  assert,
}) => {
  assert.deepEqual(linePrice('101', 1, 5000, false), {
    subtotal: 101n,
    tax: 51n,
    includedTax: 0n,
    total: 152n,
  })
  assert.equal(linePrice('9007199254740993', 2, 0, false).total.toString(), '18014398509481986')
})

test('inclusive tax is disclosed without adding it twice', ({ assert }) => {
  assert.deepEqual(linePrice('11500', 1, 1500, true), {
    subtotal: 11500n,
    tax: 0n,
    includedTax: 1500n,
    total: 11500n,
  })
})

test('availability, exact expiry boundary and refund limits fail safely', ({ assert }) => {
  requireStock(5, 3, 2)
  assert.throws(() => requireStock(5, 3, 3), 'The requested quantity is unavailable')
  const now = new Date('2026-10-20T00:00:00Z')
  assert.throws(() => requireLiveHold(now, now), 'The stock reservation has expired')
  requireRefundLimit('100', '20', '80')
  assert.throws(
    () => requireRefundLimit('100', '20', '81'),
    'The refund exceeds the received amount'
  )
})

test('actors carry exactly the matching identity', ({ assert }) => {
  assert.deepEqual(actorColumns({ type: 'admin', id: 7 }), {
    actor_type: 'admin',
    actor_admin_id: 7,
    actor_user_id: null,
    system_action: null,
  })
  assert.deepEqual(actorColumns({ type: 'system', action: 'reservation_expiry' }), {
    actor_type: 'system',
    actor_admin_id: null,
    actor_user_id: null,
    system_action: 'reservation_expiry',
  })
})

test('validators reject invalid policy, quantities and normalize payment references', async ({
  assert,
}) => {
  await assert.rejects(() =>
    reservationPolicyValidator.validate({ codHours: 0, advanceHours: 2, submittedHours: 24 })
  )
  await assert.rejects(() =>
    checkoutValidator.validate({ items: [{ variantId: 1, quantity: -1 }] })
  )
  const result = await paymentSubmissionValidator.validate({
    orderId: 1,
    transactionRef: ' abc123 ',
    senderNumber: '01712345678',
  })
  assert.equal(result.transactionRef, 'ABC123')
})

test('business exceptions carry a stable status and code', ({ assert }) => {
  const error = new AppException('INSUFFICIENT_STOCK', 'Stock unavailable')
  assert.equal(error.status, 409)
  assert.equal(error.code, 'INSUFFICIENT_STOCK')
})

test('global handler preserves business status without leaking database conflict details', async ({
  assert,
}) => {
  const { default: Handler } = await import('#exceptions/handler')
  const handler = new Handler()
  const { status, body, context } = (() => {
    const result = { status: 0, body: undefined as unknown }
    const response = {
      header() {
        return this
      },
      status(value: number) {
        result.status = value
        return this
      },
      send(value: unknown) {
        result.body = value
        return value
      },
    }
    return { status: () => result.status, body: () => result.body, context: { response } }
  })()
  await handler.handle(
    new AppException('PAYMENT_REQUIRED', 'Verify payment first', 409),
    context as never
  )
  assert.equal(status(), 409)
  assert.deepEqual(body(), {
    success: false,
    error: { code: 'PAYMENT_REQUIRED', message: 'Verify payment first' },
  })
  for (const code of ['23503', 'SQLITE_CONSTRAINT_FOREIGNKEY']) {
    await handler.handle({ code, detail: 'private SQL values' }, context as never)
    assert.equal(status(), 409)
    assert.notInclude(JSON.stringify(body()), 'private SQL')
  }
  await handler.handle({ code: '23505', detail: 'private SQL values' }, context as never)
  assert.equal(status(), 409)
  assert.notInclude(JSON.stringify(body()), 'private SQL')
  await handler.handle(
    { code: 'SQLITE_CONSTRAINT_UNIQUE', message: 'private SQL' },
    context as never
  )
  assert.equal(status(), 409)
  await handler.handle({ code: 'SQLITE_BUSY', message: 'database locked' }, context as never)
  assert.equal(status(), 503)
  assert.notInclude(JSON.stringify(body()), 'database locked')
})

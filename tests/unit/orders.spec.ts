import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import limiter from '@adonisjs/limiter/services/main'
import * as validators from '#validators/orders'
import OrderThrottleMiddleware from '#middleware/order_throttle_middleware'

test('order validators bind route/header credentials and discard privileged fields', async ({
  assert,
}) => {
  const data = await validators.placeOrderValidator.validate({
    idempotencyKey: 'checkout-test-key',
    items: [{ variantId: 1, quantity: 1, price: '1' }],
    contact: { name: ' Buyer ', phone: '01712345678' },
    shipping: { areaId: 1, addressLine: 'House 1' },
    deliveryZoneId: 1,
    paymentMethodId: 1,
    userId: 99,
    status: 'delivered',
    total: '1',
  })
  assert.notProperty(data, 'userId')
  assert.notProperty(data, 'status')
  assert.notProperty(data, 'total')
  assert.notProperty(data.items[0], 'price')
  assert.equal(data.contact.phone, '+8801712345678')
  await assert.rejects(() =>
    validators.orderAccessValidator.validate({ params: { publicId: '1' } })
  )
  await assert.rejects(() =>
    validators.orderHeadersValidator.validate({ headers: { 'x-order-token': 'invalid' } })
  )
  await assert.rejects(() => validators.orderListValidator.validate({ perPage: 101 }))
  await assert.rejects(() =>
    validators.adminOrderActionValidator.validate({ params: { id: 1 }, note: '' })
  )
})

test('order creation and guest access have separate bounded IP limits', async ({ assert }) => {
  await limiter.clear(['memory'])
  const ctx = await testUtils.createHttpContext()
  const middleware = new OrderThrottleMiddleware()
  let requests = 0
  for (let i = 0; i < 10; i++)
    await middleware.handle(
      ctx,
      async () => {
        requests++
      },
      { action: 'create' }
    )
  await assert.rejects(() =>
    middleware.handle(
      ctx,
      async () => {
        requests++
      },
      { action: 'create' }
    )
  )
  assert.equal(requests, 10)
  await middleware.handle(
    ctx,
    async () => {
      requests++
    },
    { action: 'access' }
  )
  assert.equal(requests, 11)
})

import { test } from '@japa/runner'
import {
  addressCreateValidator,
  zoneCreateValidator,
  quoteValidator,
  areaCreateValidator,
} from '#validators/delivery'
import { taxRateCreateValidator } from '#validators/taxes'
import { recommendationValidator } from '#validators/catalog'
import { openapi } from '../../app/modules/documentation/openapi.js'

test('delivery and address validators normalize phone/codes and discard ownership and total overrides', async ({
  assert,
}) => {
  const address = await addressCreateValidator.validate({
    label: ' Home ',
    recipientName: ' Buyer ',
    phone: '01712345678',
    areaId: 1,
    addressLine: ' House 1 ',
    userId: 999,
  })
  assert.equal(address.phone, '+8801712345678')
  assert.equal(address.label, 'Home')
  assert.notProperty(address, 'userId')
  const area = await areaCreateValidator.validate({
    name: 'Dhaka',
    code: ' dhk ',
    kind: 'division',
  })
  assert.equal(area.code, 'DHK')
  const quote = await quoteValidator.validate({
    areaId: 1,
    total: '1',
    tax: '0',
    userId: 999,
    items: [{ variantId: 1, quantity: 1 }],
  })
  assert.deepEqual(quote, { areaId: 1 })
  await assert.rejects(() => addressCreateValidator.validate({ ...address, phone: '+12025550123' }))
  await assert.rejects(() =>
    zoneCreateValidator.validate({ name: 'Zone', fee: '0.5', minDays: 1, maxDays: 3 })
  )
  await assert.rejects(() =>
    recommendationValidator.validate({ params: { slug: 'product' }, limit: 21 })
  )
})

test('tax rate inputs accept explicit zero rates and ISO dates and document query params correctly', async ({
  assert,
}) => {
  const input = {
    params: { id: 1 },
    name: 'Explicit zero',
    rateBps: 0,
    startsAt: '2026-10-21T10:00:00+06:00',
    endsAt: null,
  }
  const rate = await taxRateCreateValidator.validate(input)
  assert.equal(rate.startsAt.toUTC().toISO(), '2026-10-21T04:00:00.000Z')
  assert.isNull(rate.endsAt)
  await assert.rejects(() => taxRateCreateValidator.validate({ ...input, rateBps: 10001 }))
  await assert.rejects(() => taxRateCreateValidator.validate({ ...input, startsAt: 'tomorrow' }))
  const operation = openapi.paths['/api/v1/products/{slug}/recommendations']!.get!
  assert.deepEqual(
    operation.parameters?.map((parameter) => [parameter.name, parameter.in]),
    [
      ['slug', 'path'],
      ['limit', 'query'],
    ]
  )
  const rates = openapi.paths['/api/v1/admin/tax-classes/{id}/rates']!.get!
  assert.isFalse(
    rates.parameters?.some((parameter) => parameter.in === 'query' && parameter.name === 'params')
  )
})

test('checkout quotes enforce their IP rate limit before running the action', async ({
  assert,
}) => {
  const { default: testUtils } = await import('@adonisjs/core/services/test_utils')
  const { default: CheckoutThrottleMiddleware } =
    await import('#middleware/checkout_throttle_middleware')
  const ctx = await testUtils.createHttpContext()
  const throttle = new CheckoutThrottleMiddleware()
  let calls = 0
  for (let count = 0; count < 60; count++)
    await throttle.handle(ctx, async () => {
      calls++
    })
  try {
    await throttle.handle(ctx, async () => {
      calls++
    })
    assert.fail('The sixty-first quote must be rejected')
  } catch (error) {
    assert.equal((error as { status: number }).status, 429)
  }
  assert.equal(calls, 60)
})

import Address from '#models/address'
import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import { DateTime } from 'luxon'
import Admin from '#models/admin'
import User from '#models/user'
import Category from '#models/category'
import Product from '#models/product'
import ProductVariant from '#models/product_variant'
import DeliveryArea from '#models/delivery_area'
import DeliveryZone from '#models/delivery_zone'
import PaymentMethod from '#models/payment_method'
import Order from '#models/order'
import Setting from '#models/setting'
import TaxClass from '#models/tax_class'
import TaxRate from '#models/tax_rate'
import CheckoutService from '../../app/modules/orders/checkout_service.js'
import InventoryService from '../../app/modules/inventory/inventory_service.js'
import OrdersService from '../../app/modules/orders/orders_service.js'
import OrdersController from '../../app/modules/orders/orders_controller.js'
import { sessionRequest } from '../helpers/session_request.js'
import { databaseDate } from '../../app/helpers/database_values.js'

const enabled = process.env.RUN_DB_TESTS === 'true'
const isolated =
  env.get('DB_CONNECTION', 'sqlite') === 'pg'
    ? env.get('DB_DATABASE')?.endsWith('_test')
    : env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3')
if (enabled && (env.get('NODE_ENV') !== 'test' || !isolated))
  throw new Error('Orders tests require an isolated *_test database')
const checkout = new CheckoutService()
const inventory = new InventoryService()
const orders = new OrdersService()
async function fixture(stock = 5) {
  const suffix = randomUUID()
  const admin = await Admin.create({
    fullName: 'Test owner',
    email: `${suffix}@owner.test`,
    password: 'test-only-password',
    status: 'active',
    isSuperAdmin: true,
  })
  const category = await Category.create({ name: 'Order fixture', slug: suffix, isVisible: true })
  const product = await Product.create({
    name: 'Order fixture',
    slug: suffix,
    categoryId: category.id,
    status: 'published',
    publishedAt: DateTime.utc().minus({ minutes: 1 }),
  })
  const variant = await ProductVariant.create({
    productId: product.id,
    sku: suffix.toUpperCase(),
    price: '10000',
    stockQty: stock,
    reservedQty: 0,
    minPurchaseQty: 1,
    isActive: true,
  })
  const area = await DeliveryArea.create({
    name: 'Test delivery area',
    code: suffix,
    kind: 'area',
    isActive: true,
  })
  const zone = await DeliveryZone.create({
    name: 'Test zone',
    fee: '5000',
    minDays: 1,
    maxDays: 3,
    codAvailable: true,
    isActive: true,
  })
  await db.table('delivery_zone_areas').insert({ zone_id: zone.id, area_id: area.id })
  const method = await PaymentMethod.create({
    code: `cod-${suffix.slice(0, 24)}`,
    name: 'Test COD',
    kind: 'cod',
    instructions: {},
    isActive: true,
  })
  const data = {
    idempotencyKey: randomUUID(),
    items: [{ variantId: variant.id, quantity: 1 }],
    contact: { name: 'Buyer', phone: '+8801712345678' },
    shipping: { areaId: area.id, addressLine: 'House 1, Road 2' },
    deliveryZoneId: zone.id,
    paymentMethodId: method.id,
  }
  return {
    admin,
    category,
    product,
    variant,
    area,
    zone,
    method,
    data,
    identity: { guestToken: randomBytes(32).toString('hex') },
  }
}
async function backdate(id: number) {
  const placed = DateTime.utc().minus({ days: 2 })
  const expired = placed.plus({ hours: 24 })
  await db
    .from('orders')
    .where('id', id)
    .update({
      placed_at: databaseDate(placed.toJSDate()),
      reservation_expires_at: databaseDate(expired.toJSDate()),
    })
  await db
    .from('inventory_reservations')
    .where('order_id', id)
    .update({ expires_at: databaseDate(expired.toJSDate()) })
}

test.group('Order placement and lifecycle', (group) => {
  group.setup(async () => {
    if (enabled) await testUtils.boot()
  })
  group.each.setup(async () => {
    if (enabled) await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })
  test('server totals, durable snapshots, hashed access and idempotent checkout retries', async ({
    assert,
  }) => {
    const f = await fixture(10)
    await f.variant.merge({ maxPurchaseQty: 5 }).save()
    f.data.items[0].quantity = 6
    const first = await checkout.create(
      { ...f.data, total: '1', price: '1', status: 'delivered' },
      f.identity,
      true
    )
    const repeat = await checkout.create(f.data, f.identity, true)
    assert.equal(repeat.order.id, first.order.id)
    assert.equal(repeat.accessCredential, first.accessCredential)
    assert.notEqual(first.order.access_token_hash, first.accessCredential)
    assert.equal(first.order.total, '65000')
    assert.equal(first.order.status, 'pending_confirmation')
    assert.equal(first.order.payment_status, 'unpaid')
    await assert.rejects(
      () =>
        checkout.create(
          { ...f.data, items: [{ variantId: f.variant.id, quantity: 2 }] },
          f.identity,
          true
        ),
      'This checkout key was used for different contents'
    )
    await f.variant.refresh()
    assert.equal(f.variant.stockQty, 4)
    assert.equal(f.variant.reservedQty, 0)
    await f.product.merge({ name: 'Edited after order' }).save()
    const saved = await orders.read(first.order.public_id, {
      accessCredential: first.accessCredential,
    })
    assert.equal(saved.items[0].productName, 'Order fixture')
    assert.equal(saved.items[0].unitPrice, '10000')
  }).skip(!enabled)
  test('guest claims require verified contact and saved addresses are snapshotted', async ({
    assert,
  }) => {
    const f = await fixture()
    const customer = await User.create({
      email: randomUUID() + '@example.test',
      fullName: 'Buyer',
      password: 'private-password',
      status: 'active',
      phone: f.data.contact.phone,
    })
    const other = await User.create({
      email: randomUUID() + '@example.test',
      fullName: 'Another buyer',
      password: 'private-password',
      status: 'active',
    })
    const guest = await checkout.create(f.data, f.identity, true)
    const reference = guest.order.public_id
    await assert.rejects(() => orders.claim(reference, customer.id, guest.accessCredential))
    await customer.merge({ phoneVerifiedAt: DateTime.utc() }).save()
    await assert.rejects(() => orders.claim(reference, customer.id, 'a'.repeat(64)))
    const claimed = await orders.claim(reference, customer.id, guest.accessCredential)
    assert.equal(claimed.userId, customer.id)
    await assert.rejects(() => orders.claim(reference, other.id, guest.accessCredential))
    await assert.rejects(() => orders.read(reference, { accessCredential: guest.accessCredential }))
    const repeatedClaim = await orders.claim(reference, customer.id, guest.accessCredential)
    assert.equal(repeatedClaim.userId, customer.id)

    const address = await Address.create({
      userId: customer.id,
      label: 'Home',
      recipientName: f.data.contact.name,
      phone: f.data.contact.phone,
      areaId: f.area.id,
      addressLine: f.data.shipping.addressLine,
      landmark: 'Near the market',
      isDefault: true,
    })
    const payload = {
      ...f.data,
      addressId: address.id,
      idempotencyKey: randomUUID(),
      shipping: { ...f.data.shipping, landmark: 'Near the market' },
    }
    await assert.rejects(() => checkout.create(payload, { userId: other.id }, true))
    const placed = await checkout.create(payload, { userId: customer.id }, true)
    await address
      .merge({ addressLine: 'New street address', landmark: 'Different landmark' })
      .save()
    const replay = await checkout.create(payload, { userId: customer.id }, true)
    assert.equal(replay.order.id, placed.order.id)
    const saved = await orders.read(placed.order.public_id, { userId: customer.id })
    assert.propertyVal(saved.shippingSnapshot, 'addressLine', f.data.shipping.addressLine)
    assert.propertyVal(saved.shippingSnapshot, 'landmark', 'Near the market')
  }).skip(!enabled || !env.get('CUSTOMER_MOBILE_ENABLED', false))
  test('confirmation leaves deducted COD stock alone and cancellation restores it once', async ({
    assert,
  }) => {
    const f = await fixture()
    const created = await checkout.create(f.data, f.identity, true)
    await orders.confirm(created.order.id, f.admin.id)
    await orders.confirm(created.order.id, f.admin.id)
    await f.variant.refresh()
    assert.equal(f.variant.stockQty, 4)
    assert.equal(f.variant.reservedQty, 0)
    await orders.process(created.order.id, f.admin.id, 'Packing')
    await assert.rejects(
      () =>
        orders.cancel(
          created.order.public_id,
          { accessCredential: created.accessCredential },
          'Changed plans'
        ),
      'This order can no longer be cancelled'
    )
    await orders.cancelByAdmin(created.order.id, f.admin.id, 'Changed plans')
    await orders.cancelByAdmin(created.order.id, f.admin.id, 'Retry')
    await f.variant.refresh()
    assert.equal(f.variant.stockQty, 5)
    assert.equal(f.variant.reservedQty, 0)
    const movements = await db.from('inventory_movements').where('order_id', created.order.id)
    assert.deepEqual(
      movements.map((row) => row.change_qty).sort((a, b) => a - b),
      [-1, 1]
    )
    await assert.rejects(() => orders.process(created.order.id, f.admin.id, 'Invalid transition'))
  }).skip(!enabled)
  test('checkout rejects selecting a district alone and snapshots the district of a valid area', async ({
    assert,
  }) => {
    const f = await fixture()
    const district = await DeliveryArea.create({
      name: 'Dhaka',
      code: randomUUID(),
      kind: 'district',
      isActive: true,
    })
    await f.area.merge({ parentId: district.id }).save()
    await assert.rejects(
      () =>
        checkout.create(
          { ...f.data, shipping: { ...f.data.shipping, areaId: district.id } },
          f.identity,
          true
        ),
      'Choose an area or upazila within the district'
    )
    const result = await checkout.create(f.data, f.identity, true)
    const order = await orders.read(result.order.order_no, {
      accessCredential: result.accessCredential,
    })
    assert.propertyVal(order.shippingSnapshot, 'district', 'Dhaka')
  }).skip(!enabled)

  test('written address checkout stores the optional alternate phone and configured fee', async ({
    assert,
  }) => {
    const f = await fixture()
    const input = {
      ...f.data,
      contact: { ...f.data.contact, alternatePhone: '01812 345678' },
      shipping: { addressLine: 'House 1, Road 2, Dhaka', instructions: 'Call at the gate' },
    }
    const result = await checkout.create(input, f.identity, true)
    const order = await orders.read(result.order.order_no, {
      accessCredential: result.accessCredential,
    })
    assert.propertyVal(order.contactSnapshot, 'alternatePhone', '+8801812345678')
    assert.propertyVal(order.shippingSnapshot, 'addressLine', input.shipping.addressLine)
    assert.propertyVal(order.shippingSnapshot, 'instructions', input.shipping.instructions)
    assert.notProperty(order.shippingSnapshot, 'areaId')
    assert.equal(order.deliveryFee, '5000')
    await assert.rejects(
      () =>
        checkout.create(
          {
            ...input,
            contact: { ...input.contact, alternatePhone: '01712 345678' },
          },
          f.identity,
          true
        ),
      'Use a different alternate phone number'
    )
  }).skip(!enabled)

  test('manual fulfillment protects transitions and records the responsible admin', async ({
    assert,
  }) => {
    const f = await fixture()
    const created = await checkout.create(f.data, f.identity, true)
    const id = created.order.id
    await assert.rejects(() => orders.updateStatus(id, f.admin.id, 'shipping'))
    await assert.rejects(() => orders.updateStatus(id, f.admin.id + 1000, 'confirmed'))
    await orders.updateStatus(id, f.admin.id, 'confirmed')
    await assert.rejects(() => orders.updateStatus(id, f.admin.id, 'delivered'))
    await orders.updateStatus(id, f.admin.id, 'shipping')
    const shipped = await orders.read(created.order.order_no, {
      accessCredential: created.accessCredential,
    })
    assert.equal(shipped.status, 'shipped')
    assert.equal(shipped.statusHistory.at(-1)?.actorAdminId, f.admin.id)
    await orders.updateStatus(id, f.admin.id, 'delivered')
    await assert.rejects(() => orders.updateStatus(id, f.admin.id, 'cancelled', 'Too late'))
    const delivered = await orders.adminRead(id)
    assert.equal(delivered.status, 'delivered')
    assert.deepEqual(
      delivered.statusHistory.map((entry) => entry.toStatus),
      ['pending_confirmation', 'confirmed', 'shipped', 'delivered']
    )

    const second = await checkout.create(
      { ...f.data, idempotencyKey: randomUUID() },
      f.identity,
      true
    )
    await orders.updateStatus(second.order.id, f.admin.id, 'confirmed')
    await orders.updateStatus(second.order.id, f.admin.id, 'shipping')
    await orders.updateStatus(second.order.id, f.admin.id, 'cancelled', 'Delivery stopped')
    const cancelled = await orders.adminRead(second.order.id)
    assert.equal(cancelled.status, 'cancelled')
    assert.notEqual(second.order.order_no, created.order.order_no)
    assert.match(second.order.order_no, /^ORDER[A-F0-9]{32}$/)
  }).skip(!enabled)

  test('checkout reclaims expired stock and the sweeper never releases it twice', async ({
    assert,
  }) => {
    const f = await fixture(1)
    const first = await checkout.create(f.data, f.identity, true)
    await backdate(first.order.id)
    const second = await checkout.create(
      { ...f.data, idempotencyKey: randomUUID() },
      f.identity,
      true
    )
    await f.variant.refresh()
    assert.equal(f.variant.reservedQty, 0)
    assert.equal(await inventory.expire(), 1)
    assert.equal(await inventory.expire(), 0)
    await f.variant.refresh()
    assert.equal(f.variant.reservedQty, 0)
    const expiredOrder = await Order.findOrFail(first.order.id)
    assert.equal(expiredOrder.status, 'cancelled')
    await backdate(second.order.id)
    await assert.rejects(
      () => orders.confirm(second.order.id, f.admin.id),
      'The stock reservation has expired'
    )
    assert.equal(await inventory.expire(), 1)
    await f.variant.refresh()
    assert.equal(f.variant.reservedQty, 0)
    assert.equal(f.variant.stockQty, 1)
  }).skip(!enabled)
  test('quantity, inactive catalog, unsupported methods and late failures roll back all effects', async ({
    assert,
  }) => {
    const f = await fixture(1)
    await assert.rejects(() =>
      checkout.create(
        { ...f.data, items: [{ variantId: f.variant.id, quantity: 2 }] },
        f.identity,
        true
      )
    )
    await f.product.merge({ publishedAt: DateTime.utc().plus({ days: 1 }) }).save()
    await assert.rejects(
      () => checkout.create(f.data, f.identity, true),
      'A selected product is unavailable'
    )
    await f.product.merge({ publishedAt: DateTime.utc().minus({ minutes: 1 }) }).save()
    await f.category.merge({ isVisible: false }).save()
    await assert.rejects(
      () => checkout.create(f.data, f.identity, true),
      'A selected product is unavailable'
    )
    await f.category.merge({ isVisible: true }).save()
    await f.method.merge({ kind: 'manual' }).save()
    await assert.rejects(
      () => checkout.create(f.data, f.identity, true),
      'Only cash on delivery is currently supported'
    )
    const claims = await db.from('checkout_idempotency').where('key', f.data.idempotencyKey)
    assert.lengthOf(claims, 0)
    await f.variant.refresh()
    assert.equal(f.variant.reservedQty, 0)
  }).skip(!enabled)
  test('tax and delivery thresholds are authoritative and reservation settings are snapshotted', async ({
    assert,
  }) => {
    const f = await fixture()
    const cls = await TaxClass.create({ name: 'Test tax', code: randomUUID() })
    await TaxRate.create({
      taxClassId: cls.id,
      name: 'Test VAT',
      rateBps: 500,
      inclusive: false,
      startsAt: DateTime.utc().minus({ days: 1 }),
      isActive: true,
    })
    await f.product.merge({ taxClassId: cls.id }).save()
    await f.zone.merge({ freeDeliveryThreshold: '10000' }).save()
    await Setting.updateOrCreate(
      { key: 'inventory.reservation_policy' },
      { value: { codHours: 3, advanceHours: 2, submittedHours: 24 } }
    )
    const created = await checkout.create(f.data, f.identity, true)
    assert.equal(created.order.tax, '500')
    assert.equal(created.order.delivery_fee, '0')
    assert.equal(created.order.total, '10500')
    const order = await Order.findOrFail(created.order.id)
    assert.equal(Math.round(order.reservationExpiresAt.diff(order.placedAt, 'hours').hours), 3)
  }).skip(!enabled)
  test('HTTP creation, guest credentials, customer ownership, CSRF and private field filtering', async ({
    assert,
  }) => {
    const f = await fixture()
    const controller = new OrdersController()
    const session = await sessionRequest(async (ctx) => ({ token: ctx.request.csrfToken }))
    const call = {
      sessionId: session.session.sessionId,
      method: 'POST',
      token: session.request.csrfToken,
      body: f.data,
    }
    const response = await sessionRequest((ctx) => controller.store(ctx), call)
    assert.equal(response.response.getStatus(), 201)
    const value = JSON.parse(JSON.stringify(response.response.getBody()))
    const publicId = value.data.order.publicId
    assert.match(value.data.accessCredential, /^[a-f0-9]{64}$/)
    assert.notProperty(value.data.order, 'accessTokenHash')
    assert.notProperty(value.data.order, 'id')
    const params = { publicId }
    await assert.rejects(
      () => sessionRequest((ctx) => controller.show(ctx), { params }),
      'Sign in or supply the private order credential'
    )
    const read = await sessionRequest((ctx) => controller.show(ctx), {
      params,
      headers: { 'x-order-token': value.data.accessCredential },
    })
    assert.equal(JSON.parse(JSON.stringify(read.response.getBody())).data.order.publicId, publicId)
    await assert.rejects(
      () =>
        sessionRequest((ctx) => controller.show(ctx), {
          params,
          headers: { 'x-order-token': 'a'.repeat(64) },
        }),
      'Order not found'
    )
    const retry = await sessionRequest((ctx) => controller.store(ctx), call)
    assert.equal(JSON.parse(JSON.stringify(retry.response.getBody())).data.order.publicId, publicId)
    await assert.rejects(() =>
      sessionRequest((ctx) => controller.store(ctx), { ...call, token: undefined })
    )
    const user = await User.create({
      email: `${randomUUID()}@buyer.test`,
      fullName: 'Buyer',
      password: 'test-buyer-password',
      status: 'active',
    })
    const loggedIn = await sessionRequest(async (ctx) => {
      await ctx.auth.use('customer').login(user)
    })
    const guestReadWhileSignedIn = await sessionRequest((ctx) => controller.show(ctx), {
      params,
      sessionId: loggedIn.session.sessionId,
      headers: { 'x-order-token': value.data.accessCredential },
    })
    assert.equal(
      JSON.parse(JSON.stringify(guestReadWhileSignedIn.response.getBody())).data.order.publicId,
      publicId
    )
    assert.notProperty(value.data.order.history[0], 'note')
    assert.notProperty(value.data.order.history[0], 'actorAdminId')
    const owned = await checkout.create(
      { ...f.data, idempotencyKey: randomUUID() },
      { userId: user.id },
      true
    )
    await assert.rejects(
      () => orders.read(owned.order.public_id, { accessCredential: owned.accessCredential }),
      'Order not found'
    )
    await assert.rejects(
      () => orders.read(owned.order.public_id, { userId: user.id + 1000 }),
      'Order not found'
    )
    const lookup = {
      method: 'POST',
      sessionId: loggedIn.session.sessionId,
      token: loggedIn.request.csrfToken,
      body: { orderId: owned.order.order_no, phone: '01712 345678' },
    }
    const tracked = await sessionRequest((ctx) => controller.track(ctx), lookup)
    assert.equal(
      JSON.parse(JSON.stringify(tracked.response.getBody())).data.order.publicId,
      owned.order.public_id
    )
    await assert.rejects(
      () =>
        sessionRequest((ctx) => controller.track(ctx), {
          ...lookup,
          body: { ...lookup.body, phone: '01812 345678' },
        }),
      'Order not found'
    )
    await assert.rejects(
      () =>
        sessionRequest((ctx) => controller.track(ctx), {
          ...lookup,
          body: { ...lookup.body, orderId: value.data.order.orderNo },
        }),
      'Order not found'
    )
    const phoneSearch = await sessionRequest((ctx) => controller.index(ctx), {
      sessionId: loggedIn.session.sessionId,
      url: '/api/v1/account/orders?phone=01712%20345678',
    })
    const results = JSON.parse(JSON.stringify(phoneSearch.response.getBody()))
    assert.deepEqual(
      results.data.map((order: { publicId: string }) => order.publicId),
      [owned.order.public_id]
    )
    assert.notProperty(results.data[0], 'contact')
    const adminMatches = await orders.list({ q: 'buyer', status: 'pending_confirmation' })
    assert.include(
      adminMatches.all().map((order) => order.id),
      owned.order.id
    )
    await assert.rejects(() =>
      sessionRequest((ctx) => controller.store(ctx), {
        ...call,
        body: {
          ...f.data,
          idempotencyKey: randomUUID(),
          contact: { name: '' },
          shipping: { addressLine: '' },
        },
      })
    )
    const now = DateTime.now().setZone('Asia/Dhaka').startOf('day')
    const dateFilter = await orders.list({ from: now, to: now, q: '01712 345678' })
    assert.include(
      dateFilter.all().map((order) => order.id),
      owned.order.id
    )
    const checkoutToken = loggedIn.request.csrfToken
    const cancelRequest = {
      method: 'POST',
      sessionId: loggedIn.session.sessionId,
      token: checkoutToken,
      body: { reason: 'Changed plans' },
      params: { publicId: owned.order.order_no },
    }
    await orders.confirm(owned.order.id, f.admin.id)
    await assert.rejects(
      () => sessionRequest((ctx) => controller.cancel(ctx), cancelRequest),
      'This order can no longer be cancelled'
    )
    const guestCancelled = await sessionRequest((ctx) => controller.cancel(ctx), {
      ...call,
      params: { publicId: value.data.order.orderNo },
      body: { reason: 'Changed plans' },
      headers: { 'x-order-token': value.data.accessCredential },
    })
    assert.equal(
      JSON.parse(JSON.stringify(guestCancelled.response.getBody())).data.order.status,
      'cancelled'
    )
    const ownOrder = await orders.read(owned.order.public_id, { userId: user.id })
    assert.equal(ownOrder.userId, user.id)
    const limited = await Admin.create({
      fullName: 'Limited',
      email: `${randomUUID()}@staff.test`,
      password: 'limited-password',
      isSuperAdmin: false,
      status: 'active',
    })
    await assert.rejects(
      () => orders.confirm(owned.order.id, limited.id),
      'This action is not permitted'
    )
  }).skip(!enabled)
})

// Independent transactions exercise the actual connection pool, outside global test transactions.
test('concurrent retries, last-unit buyers and confirmation/cancellation preserve inventory', async ({
  assert,
}) => {
  const f = await fixture(1)
  try {
    const retries = await Promise.all([
      checkout.create(f.data, f.identity, true),
      checkout.create(f.data, f.identity, true),
    ])
    assert.equal(retries[0].order.id, retries[1].order.id)
    await f.variant.refresh()
    assert.equal(f.variant.reservedQty, 0)
    await orders.cancel(
      retries[0].order.public_id,
      { accessCredential: retries[0].accessCredential },
      'Release test hold'
    )
    const results = await Promise.allSettled([
      checkout.create({ ...f.data, idempotencyKey: randomUUID() }, f.identity, true),
      checkout.create(
        { ...f.data, idempotencyKey: randomUUID() },
        { guestToken: randomBytes(32).toString('hex') },
        true
      ),
    ])
    assert.equal(results.filter((row) => row.status === 'fulfilled').length, 1)
    assert.equal(results.filter((row) => row.status === 'rejected').length, 1)
    await f.variant.refresh()
    assert.equal(f.variant.reservedQty, 0)
    assert.equal(f.variant.stockQty, 0)
    const winner = results.find((row) => row.status === 'fulfilled')
    if (!winner || winner.status !== 'fulfilled') throw new Error('Expected one completed checkout')
    await Promise.allSettled([
      orders.confirm(winner.value.order.id, f.admin.id),
      orders.cancelByAdmin(winner.value.order.id, f.admin.id, 'Concurrent cancellation'),
    ])
    await f.variant.refresh()
    assert.equal(f.variant.stockQty, 1)
    assert.equal(f.variant.reservedQty, 0)
    const cancelledOrder = await Order.findOrFail(winner.value.order.id)
    assert.equal(cancelledOrder.status, 'cancelled')
  } finally {
    await cleanupFixture(f)
  }
}).skip(!enabled)

async function cleanupFixture(f: Awaited<ReturnType<typeof fixture>>) {
  const rows = await db.from('order_items').where('variant_id', f.variant.id).select('order_id')
  const ids = rows.map((row) => row.order_id)
  if (ids.length) {
    for (const table of [
      'payments',
      'order_status_history',
      'inventory_reservations',
      'inventory_movements',
      'order_items',
      'checkout_idempotency',
    ])
      await db.from(table).whereIn('order_id', ids).delete()
    await db.from('orders').whereIn('id', ids).delete()
  }
  await f.variant.delete()
  await f.product.delete()
  await f.category.delete()
  await db.from('delivery_zone_areas').where('zone_id', f.zone.id).delete()
  await f.zone.delete()
  await f.area.delete()
  await f.method.delete()
  await f.admin.delete()
}

test('concurrent guest claims grant order access to one eligible account', async ({ assert }) => {
  const f = await fixture(1)
  const customers: User[] = []
  try {
    const phone = '+88017' + String(randomInt(10_000_000, 90_000_000))
    const email = randomUUID() + '@buyer.test'
    customers.push(
      await User.create({
        email: null,
        phone,
        phoneVerifiedAt: DateTime.utc(),
        fullName: 'Phone owner',
        password: 'private-password',
        status: 'active',
      })
    )
    customers.push(
      await User.create({
        email,
        emailVerifiedAt: DateTime.utc(),
        fullName: 'Email owner',
        password: 'private-password',
        status: 'active',
      })
    )
    const guest = await checkout.create(
      {
        ...f.data,
        contact: { ...f.data.contact, email, phone },
      },
      f.identity,
      true
    )
    const attempts = await Promise.allSettled(
      customers.map((user) => orders.claim(guest.order.public_id, user.id, guest.accessCredential))
    )
    assert.deepEqual(attempts.map((attempt) => attempt.status).sort(), ['fulfilled', 'rejected'])
    const order = await Order.findOrFail(guest.order.id)
    assert.include(
      customers.map((user) => user.id),
      order.userId!
    )
  } finally {
    await cleanupFixture(f)
    for (const customer of customers) await customer.delete()
  }
}).skip(
  !enabled ||
    !env.get('CUSTOMER_MOBILE_ENABLED', false) ||
    env.get('DB_CONNECTION', 'sqlite') !== 'pg'
)

import { databaseDate, encodeJson } from '../../app/helpers/database_values.js'
import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import CheckoutService from '../../app/modules/orders/checkout_service.js'
import InventoryService from '../../app/modules/inventory/inventory_service.js'
import RefundService from '../../app/modules/payments/refund_service.js'
import PaymentService from '../../app/modules/payments/payment_service.js'

const enabled = process.env.RUN_DB_TESTS === 'true'

// These tests insert/delete fixtures only. They NEVER create schema or run migrations.
const testConnection = env.get('DB_CONNECTION', 'sqlite')
const isolatedDatabase =
  testConnection === 'pg'
    ? env.get('DB_DATABASE')?.endsWith('_test')
    : env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3')
if (enabled && (env.get('NODE_ENV') !== 'test' || !isolatedDatabase)) {
  throw new Error(
    'Integration tests require an isolated *_test.sqlite3 file or PostgreSQL *_test database'
  )
}

function insertedId(row: number | { id: number }) {
  return typeof row === 'number' ? row : row.id
}

test.group('Commerce database invariants', (group) => {
  let adminId: number
  let limitedAdminId: number
  let variantId: number
  let productId: number
  let categoryId: number
  let areaId: number
  let zoneId: number
  let codId: number
  let manualId: number
  const checkout = new CheckoutService()
  const inventory = new InventoryService()
  const payments = new PaymentService()
  const guestToken = randomUUID()
  const identity = { guestToken }

  group.each.setup(async () => {
    if (!enabled) return
    const suffix = randomUUID()
    const [admin] = await db
      .table('admins')
      .insert({
        full_name: 'Test owner',
        email: `${suffix}@test.invalid`,
        password: 'fixture-not-a-login',
        is_super_admin: true,
      })
      .returning('id')
    adminId = insertedId(admin)
    const [limited] = await db
      .table('admins')
      .insert({
        full_name: 'No grants',
        email: `limited-${suffix}@test.invalid`,
        password: 'fixture-not-a-login',
      })
      .returning('id')
    limitedAdminId = insertedId(limited)
    const [area] = await db
      .table('delivery_areas')
      .insert({ code: suffix, name: 'Test area', kind: 'area' })
      .returning('id')
    areaId = insertedId(area)
    const [zone] = await db
      .table('delivery_zones')
      .insert({ name: 'Test zone', fee: '5000', min_days: 1, max_days: 3 })
      .returning('id')
    zoneId = insertedId(zone)
    await db.table('delivery_zone_areas').insert({ zone_id: zoneId, area_id: areaId })
    const [category] = await db
      .table('categories')
      .insert({ name: 'Test category', slug: suffix })
      .returning('id')
    categoryId = insertedId(category)
    const [product] = await db
      .table('products')
      .insert({
        name: 'Test product',
        slug: suffix,
        category_id: categoryId,
        status: 'published',
        published_at: databaseDate(new Date()),
      })
      .returning('id')
    productId = insertedId(product)
    const [variant] = await db
      .table('product_variants')
      .insert({ product_id: productId, sku: suffix.toUpperCase(), price: '10000' })
      .returning('id')
    variantId = insertedId(variant)
    const [cod] = await db
      .table('payment_methods')
      .insert({
        code: `cod-${suffix}`,
        name: 'Test COD',
        kind: 'cod',
        instructions: encodeJson({}),
      })
      .returning('id')
    codId = insertedId(cod)
    const [manual] = await db
      .table('payment_methods')
      .insert({
        code: `manual-${suffix.slice(0, 24)}`,
        name: 'Test manual',
        kind: 'manual',
        instructions: encodeJson({}),
      })
      .returning('id')
    manualId = insertedId(manual)
    await inventory.adjust(
      { variantId, changeQty: 1, operationKey: `initial-${suffix}`, note: 'Test opening balance' },
      adminId
    )
  })

  group.each.teardown(async () => {
    if (!enabled || !variantId) return
    // Delete only this fixture's records, respecting FKs; never truncate shared tables.
    const orderRows = await db.from('order_items').where('variant_id', variantId).select('order_id')
    const ids = orderRows.map((row) => row.order_id)
    if (ids.length) {
      const refunds = await db.from('refunds').whereIn('order_id', ids).select('id')
      if (refunds.length)
        await db
          .from('refund_allocations')
          .whereIn(
            'refund_id',
            refunds.map((refund) => refund.id)
          )
          .delete()
      await db.from('refunds').whereIn('order_id', ids).delete()

      const paymentRows = await db.from('payments').whereIn('order_id', ids).select('id')
      const paymentIds = paymentRows.map((row) => row.id)
      if (paymentIds.length) {
        await db.from('payment_events').whereIn('payment_id', paymentIds).delete()
        await db.from('payment_submissions').whereIn('payment_id', paymentIds).delete()
        await db.from('payments').whereIn('id', paymentIds).delete()
      }
      for (const table of [
        'checkout_idempotency',
        'order_status_history',
        'inventory_reservations',
        'order_items',
      ]) {
        await db.from(table).whereIn('order_id', ids).delete()
      }
      await db.from('inventory_movements').where('variant_id', variantId).delete()
      await db.from('orders').whereIn('id', ids).delete()
    } else await db.from('inventory_movements').where('variant_id', variantId).delete()
    await db.from('product_variants').where('id', variantId).delete()
    await db.from('products').where('id', productId).delete()
    await db.from('categories').where('id', categoryId).delete()
    await db.from('delivery_zone_areas').where('area_id', areaId).delete()
    await db.from('delivery_zones').where('id', zoneId).delete()
    await db.from('delivery_areas').where('id', areaId).delete()
    await db.from('payment_methods').whereIn('id', [codId, manualId]).delete()
    await db.from('admins').whereIn('id', [adminId, limitedAdminId]).delete()
  })

  function input(method = codId, key = randomUUID()) {
    return {
      idempotencyKey: key,
      items: [{ variantId, quantity: 1 }],
      contact: { name: 'Test guest', phone: '01712345678' },
      shipping: { areaId, addressLine: 'Test address' },
      deliveryZoneId: zoneId,
      paymentMethodId: method,
    }
  }

  test('concurrent checkout cannot sell the last unit twice', async ({ assert }) => {
    const results = await Promise.allSettled([
      checkout.create(input(), identity),
      checkout.create(input(), { guestToken: randomUUID() }),
    ])
    assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1)
    const variant = await db.from('product_variants').where('id', variantId).firstOrFail()
    assert.equal(variant.reserved_qty, 0)
    assert.equal(variant.stock_qty, 0)
  }).skip(!enabled)

  test('concurrent idempotent requests return the same committed order', async ({ assert }) => {
    const payload = input()
    const [a, b] = await Promise.all([
      checkout.create(payload, identity),
      checkout.create(payload, identity),
    ])
    assert.equal(a.order.id, b.order.id)
    assert.equal(a.accessCredential, b.accessCredential)
    await assert.rejects(() =>
      checkout.create({ ...payload, contact: { ...payload.contact, name: 'Changed' } }, identity)
    )
  }).skip(!enabled)

  test('checkout reclaims an expired hold even without the sweeper', async ({ assert }) => {
    const first = await checkout.create(input(), identity)
    const expired = new Date(Date.now() - 1000)
    await db
      .from('orders')
      .where('id', first.order.id)
      .update({
        placed_at: databaseDate(new Date(expired.getTime() - 86400000)),
        reservation_expires_at: databaseDate(expired),
      })
    await db
      .from('inventory_reservations')
      .where('order_id', first.order.id)
      .update({ expires_at: databaseDate(expired) })
    const second = await checkout.create(input(), { guestToken: randomUUID() })
    assert.notEqual(second.order.id, first.order.id)
    await inventory.expire()
    const expiredOrder = await db.from('orders').where('id', first.order.id).firstOrFail()
    const availableVariant = await db.from('product_variants').where('id', variantId).firstOrFail()
    assert.equal(expiredOrder.status, 'cancelled')
    assert.equal(availableVariant.reserved_qty, 0)
    assert.equal(availableVariant.stock_qty, 0)
  }).skip(!enabled)

  test('confirmation and expiry cannot consume or release the same unit twice', async ({
    assert,
  }) => {
    const created = await checkout.create(input(), identity)
    const expired = new Date(Date.now() - 1000)
    await db
      .from('orders')
      .where('id', created.order.id)
      .update({
        placed_at: databaseDate(new Date(expired.getTime() - 86400000)),
        reservation_expires_at: databaseDate(expired),
      })
    await db
      .from('inventory_reservations')
      .where('order_id', created.order.id)
      .update({ expires_at: databaseDate(expired) })
    await Promise.allSettled([inventory.confirm(created.order.id, adminId), inventory.expire()])
    const variant = await db.from('product_variants').where('id', variantId).firstOrFail()
    assert.equal(variant.stock_qty, 1)
    assert.equal(variant.reserved_qty, 0)
  }).skip(!enabled)

  test('late genuine payment is recorded for manual resolution under concurrent expiry', async ({
    assert,
  }) => {
    const created = await checkout.create(input(manualId), identity)
    const orderIdentity = { accessCredential: created.accessCredential }
    const submission = await payments.submit(
      { orderId: created.order.id, transactionRef: randomUUID() },
      orderIdentity
    )
    const expired = new Date(Date.now() - 1000)
    await db
      .from('orders')
      .where('id', created.order.id)
      .update({
        placed_at: databaseDate(new Date(expired.getTime() - 86400000)),
        reservation_expires_at: databaseDate(expired),
      })
    await db
      .from('inventory_reservations')
      .where('order_id', created.order.id)
      .update({ expires_at: databaseDate(expired) })
    await Promise.all([
      payments.review(
        {
          submissionId: insertedId(submission),
          decision: 'approved',
          receivedAmount: created.order.total,
          note: 'Funds independently confirmed',
        },
        adminId
      ),
      inventory.expire(),
    ])
    const order = await db.from('orders').where('id', created.order.id).firstOrFail()
    assert.equal(order.status, 'cancelled')
    assert.equal(order.payment_status, 'verified')
    assert.isTrue(Boolean(order.payment_resolution_required))
    const variant = await db.from('product_variants').where('id', variantId).firstOrFail()
    assert.equal(variant.stock_qty, 1)
    assert.equal(variant.reserved_qty, 0)
  }).skip(!enabled)

  test('rejected advance payment can switch to COD without extending the hold', async ({
    assert,
  }) => {
    const created = await checkout.create(input(manualId), identity)
    const orderIdentity = { accessCredential: created.accessCredential }
    const submission = await payments.submit(
      { orderId: created.order.id, transactionRef: randomUUID() },
      orderIdentity
    )
    await payments.review(
      { submissionId: insertedId(submission), decision: 'rejected', note: 'Reference not found' },
      adminId
    )
    const before = await db.from('orders').where('id', created.order.id).firstOrFail()
    await payments.switchMethod(created.order.id, codId, orderIdentity)
    const after = await db.from('orders').where('id', created.order.id).firstOrFail()
    assert.equal(
      new Date(after.reservation_expires_at).getTime(),
      new Date(before.reservation_expires_at).getTime()
    )
    assert.equal(after.payment_status, 'unpaid')
  }).skip(!enabled)

  test('guest credentials and admin grants protect payment and inventory operations', async ({
    assert,
  }) => {
    const created = await checkout.create(input(manualId), identity)
    await assert.rejects(() =>
      payments.submit(
        { orderId: created.order.id, transactionRef: randomUUID() },
        { accessCredential: 'incorrect' }
      )
    )
    await assert.rejects(() =>
      inventory.adjust(
        { variantId, changeQty: 1, operationKey: randomUUID(), note: 'Unauthorized' },
        limitedAdminId
      )
    )
    await assert.rejects(() =>
      inventory.adjust(
        { variantId, changeQty: -1, operationKey: randomUUID(), note: 'Below held stock' },
        adminId
      )
    )
  }).skip(!enabled)

  test('database rejects negative stock, duplicate SKUs and inconsistent actors', async ({
    assert,
  }) => {
    await assert.rejects(() =>
      db.from('product_variants').where('id', variantId).update({ stock_qty: -1 })
    )
    const variant = await db.from('product_variants').where('id', variantId).firstOrFail()
    await assert.rejects(() =>
      db
        .table('product_variants')
        .insert({ product_id: productId, sku: variant.sku, option_signature: 'other', price: '1' })
    )
    await assert.rejects(() =>
      db.table('inventory_movements').insert({
        variant_id: variantId,
        change_qty: 1,
        reason: 'adjustment',
        operation_key: randomUUID(),
        actor_type: 'admin',
        actor_user_id: 1,
      })
    )
  }).skip(!enabled)

  test('confirmation and cancellation are idempotent and preserve snapshots', async ({
    assert,
  }) => {
    const created = await checkout.create(input(), identity)
    await Promise.all([
      inventory.confirm(created.order.id, adminId),
      inventory.confirm(created.order.id, adminId),
    ])
    await db.from('products').where('id', productId).update({ name: 'Changed catalog name' })
    const itemSnapshot = await db
      .from('order_items')
      .where('order_id', created.order.id)
      .firstOrFail()
    assert.equal(itemSnapshot.product_name, 'Test product')
    await Promise.all([
      inventory.cancel(created.order.id, { type: 'admin', id: adminId }, 'Cancelled'),
      inventory.cancel(created.order.id, { type: 'admin', id: adminId }, 'Cancelled'),
    ])
    const variant = await db.from('product_variants').where('id', variantId).firstOrFail()
    assert.equal(variant.stock_qty, 1)
    assert.equal(variant.reserved_qty, 0)
  }).skip(!enabled)

  test('concurrent refund claims cannot exceed verified collections', async ({ assert }) => {
    const created = await checkout.create(input(manualId), identity)
    const submission = await payments.submit(
      { orderId: created.order.id, transactionRef: randomUUID() },
      { accessCredential: created.accessCredential }
    )
    await payments.review(
      {
        submissionId: insertedId(submission),
        decision: 'approved',
        receivedAmount: created.order.total,
        note: 'Funds confirmed',
      },
      adminId
    )
    const payment = await db
      .from('payments')
      .where('order_id', created.order.id)
      .where('is_active', true)
      .firstOrFail()
    const item = await db.from('order_items').where('order_id', created.order.id).firstOrFail()
    const service = new RefundService()
    const payload = {
      paymentId: payment.id,
      amount: created.order.total,
      reason: 'Full refund',
      allocations: [
        { kind: 'item', orderItemId: item.id, amount: '10000' },
        { kind: 'shipping', amount: '5000' },
      ],
    }
    const results = await Promise.allSettled([
      service.request({ ...payload, operationKey: randomUUID() }, adminId),
      service.request({ ...payload, operationKey: randomUUID() }, adminId),
    ])
    assert.equal(results.filter((value) => value.status === 'fulfilled').length, 1)
    const [refund] = await db.from('refunds').where('payment_id', payment.id)
    await Promise.all([
      service.complete(refund.id, adminId, 'REFUND-TEST'),
      service.complete(refund.id, adminId, 'REFUND-TEST'),
    ])
    const completed = await db.from('payments').where('id', payment.id).firstOrFail()
    assert.equal(completed.status, 'refunded')
    assert.equal(String(completed.refunded_amount), String(payment.received_amount))
  }).skip(!enabled)
})

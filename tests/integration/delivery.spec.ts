import { randomBytes, randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import User from '#models/user'
import Admin from '#models/admin'
import Address from '#models/address'
import Order from '#models/order'
import ProductVariant from '#models/product_variant'
import Product from '#models/product'
import { createProductValidator } from '#validators/catalog'
import DeliveryService from '../../app/modules/delivery/delivery_service.js'
import AddressService from '../../app/modules/delivery/address_service.js'
import TaxesService from '../../app/modules/taxes/taxes_service.js'
import CartService from '../../app/modules/shopping/cart_service.js'
import QuoteService from '../../app/modules/shopping/quote_service.js'
import ProductsService from '../../app/modules/catalog/products_service.js'
import CategoriesService from '../../app/modules/catalog/categories_service.js'
import AddressesController from '../../app/modules/delivery/addresses_controller.js'
import DeliveryController from '../../app/modules/delivery/delivery_controller.js'
import QuoteController from '../../app/modules/shopping/quote_controller.js'
import ProductsController from '../../app/modules/catalog/products_controller.js'
import AuthMiddleware from '#middleware/auth_middleware'
import PermissionMiddleware from '#middleware/permission_middleware'
import { sessionRequest } from '../helpers/session_request.js'

const enabled = process.env.RUN_DB_TESTS === 'true'
if (
  enabled &&
  (env.get('NODE_ENV') !== 'test' || !env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3'))
)
  throw new Error('Delivery tests require an isolated SQLite test database')
const delivery = new DeliveryService()
const addresses = new AddressService()
const taxes = new TaxesService()
const carts = new CartService()
const quotes = new QuoteService()
const products = new ProductsService()
async function user() {
  return User.create({
    fullName: 'Buyer',
    email: `${randomUUID()}@test.invalid`,
    password: 'buyer-password',
    status: 'active',
  })
}
async function hierarchy() {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()
  const division = await delivery.saveArea({
    name: 'Division',
    code: `DIV-${suffix}`,
    kind: 'division',
  })
  const district = await delivery.saveArea({
    name: 'District',
    code: `DIS-${suffix}`,
    kind: 'district',
    parentId: division.id,
  })
  const area = await delivery.saveArea({
    name: 'Area',
    code: `AREA-${suffix}`,
    kind: 'area',
    parentId: district.id,
  })
  return { division, district, area, suffix }
}
async function fixture() {
  const locations = await hierarchy()
  const zone = await delivery.saveZone({
    name: 'Standard',
    fee: '500',
    freeDeliveryThreshold: '15000',
    minDays: 1,
    maxDays: 3,
  })
  await delivery.replaceAreas(zone.id, [locations.division.id])
  const category = await new CategoriesService().create({
    name: 'Category',
    slug: `category-${locations.suffix.toLowerCase()}`,
  })
  const product = await products.create(
    await createProductValidator.validate({
      name: 'Product',
      slug: `product-${locations.suffix.toLowerCase()}`,
      categoryId: category.id,
      variants: [{ sku: `SKU-${locations.suffix}`, price: '5000', maxPurchaseQty: 5 }],
    })
  )
  await products.update(product.id, { status: 'published' })
  const variant = await ProductVariant.findOrFail(product.variants[0].id)
  await variant.merge({ stockQty: 20, reservedQty: 0 }).save()
  const owner = { guestToken: randomBytes(32).toString('hex') }
  const cart = await carts.add(owner, variant.id, 2)
  return { ...locations, zone, category, product, variant, owner, cart }
}
function addressInput(areaId: number) {
  return {
    label: 'Home',
    recipientName: 'Buyer',
    phone: '+8801712345678',
    areaId,
    addressLine: 'House 1, Road 2',
  }
}

test.group('Delivery, saved addresses, taxes and checkout quotes', (group) => {
  group.setup(async () => {
    if (enabled) await testUtils.boot()
  })
  group.each.setup(async () => {
    if (enabled) await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })
  test('delivery hierarchy rejects cycles and invalid kinds, hiding disabled ancestors', async ({
    assert,
  }) => {
    const { division, district, area, suffix } = await hierarchy()
    await assert.rejects(() => delivery.saveArea({ parentId: area.id }, division.id))
    await assert.rejects(
      () => delivery.saveArea({ kind: 'division' }, district.id),
      'Parent areas must have a broader kind than their children'
    )
    await assert.rejects(
      () => delivery.saveArea({ kind: 'area' }, division.id),
      'The area kind conflicts with existing child areas'
    )
    const children = await delivery.areas({ parentId: district.id })
    assert.deepEqual(
      children.all().map((row) => row.id),
      [area.id]
    )
    const upazila = await delivery.saveArea({
      name: 'Upazila',
      code: `UP-${suffix}`,
      kind: 'upazila',
      parentId: district.id,
    })
    await delivery.saveArea({ parentId: upazila.id, name: 'Area 100%' }, area.id)
    const searched = await delivery.areas({ q: '%' })
    assert.deepEqual(
      searched.all().map((row) => row.id),
      [area.id]
    )
    await delivery.saveArea({ isActive: false }, division.id)
    const hiddenSearch = await delivery.areas({ q: '%' })
    assert.lengthOf(hiddenSearch.all(), 0)
    const hidden = await delivery.areas({ parentId: district.id })
    assert.lengthOf(hidden.all(), 0)
    const visibleToAdmin = await delivery.areas({ parentId: district.id }, true)
    assert.lengthOf(visibleToAdmin.all(), 1)
    await assert.rejects(() => delivery.path(area.id), 'This delivery area is unavailable')
  }).skip(!enabled)
  test('delivery zones resolve closest overrides without fallback and replace mappings atomically', async ({
    assert,
  }) => {
    const { division, district, area } = await hierarchy()
    const broad = await delivery.saveZone({ name: 'Broad', fee: '700', minDays: 1, maxDays: 5 })
    assert.isNull(broad.freeDeliveryThreshold)
    await delivery.replaceAreas(broad.id, [division.id])
    const inherited = await delivery.options(area.id)
    assert.equal(inherited.zone.id, broad.id)
    assert.deepEqual(
      inherited.areaPath.map((row) => row.id),
      [division.id, district.id, area.id]
    )
    const local = await delivery.saveZone({
      name: 'Local',
      fee: '200',
      freeDeliveryThreshold: '0',
      minDays: 0,
      maxDays: 1,
    })
    await delivery.replaceAreas(local.id, [area.id])
    const specific = await delivery.options(area.id)
    assert.equal(specific.zone.id, local.id)
    await assert.rejects(
      () => delivery.replaceAreas(broad.id, [area.id]),
      'Remove the area from its current zone before assigning it here'
    )
    const unchanged = await delivery.zone(broad.id)
    assert.deepEqual(unchanged.areaIds, [division.id])
    await assert.rejects(
      () => delivery.saveZone({ maxDays: 0 }, broad.id),
      'Maximum delivery days cannot be below minimum days'
    )
    await delivery.saveZone({ isActive: false }, local.id)
    await assert.rejects(() => delivery.options(area.id), 'No delivery zone serves this address')
    await delivery.replaceAreas(local.id, [])
    const fallback = await delivery.options(area.id)
    assert.equal(fallback.zone.id, broad.id)
  }).skip(!enabled)
  test('address ownership and the single default survive updates, switching and deletion', async ({
    assert,
  }) => {
    const { area, division } = await hierarchy()
    const customer = await user()
    const other = await user()
    const first = await addresses.save(customer.id, addressInput(area.id))
    assert.isTrue(first.isDefault)
    assert.isNull(first.postalCode)
    const edited = await addresses.save(customer.id, { label: 'Updated' }, first.id)
    assert.isTrue(edited.isDefault)
    const firstReloaded = await addresses.get(customer.id, first.id)
    assert.isTrue(firstReloaded.isDefault)
    const second = await addresses.save(customer.id, {
      ...addressInput(area.id),
      label: 'Work',
      isDefault: true,
    })
    const defaults = await Address.query().where('user_id', customer.id).where('is_default', true)
    assert.deepEqual(
      defaults.map((row) => row.id),
      [second.id]
    )
    await assert.rejects(() => addresses.get(other.id, second.id), 'Address not found')
    await assert.rejects(
      () => addresses.save(other.id, { label: 'Stolen' }, second.id),
      'Address not found'
    )
    await assert.rejects(() => addresses.remove(other.id, second.id), 'Address not found')
    await assert.rejects(
      () => addresses.save(customer.id, { isDefault: false }, second.id),
      'Choose another default address before removing this default'
    )
    await addresses.remove(customer.id, second.id)
    const promoted = await addresses.get(customer.id, first.id)
    assert.isTrue(promoted.isDefault)
    await delivery.saveArea({ isActive: false }, division.id)
    await assert.rejects(
      () => addresses.save(customer.id, addressInput(area.id)),
      'This delivery area is unavailable'
    )
  }).skip(!enabled)
  test('tax schedules reject overlap, allow adjacent windows and normalize timezone offsets', async ({
    assert,
  }) => {
    const code = randomUUID().slice(0, 8).toUpperCase()
    const taxClass = await taxes.saveClass({ name: 'Configured class', code })
    const now = DateTime.utc().startOf('second')
    const first = await taxes.saveRate(taxClass.id, {
      name: 'First',
      rateBps: 500,
      startsAt: now.minus({ hours: 1 }).setZone('Asia/Dhaka'),
      endsAt: now.plus({ hours: 1 }).setZone('Asia/Dhaka'),
    })
    assert.equal(first.startsAt.toUTC().toMillis(), now.minus({ hours: 1 }).toMillis())
    await assert.rejects(
      () => taxes.saveRate(taxClass.id, { name: 'Overlap', rateBps: 1000, startsAt: now }),
      'Active tax rate schedules cannot overlap'
    )
    const second = await taxes.saveRate(taxClass.id, {
      name: 'Next',
      rateBps: 1000,
      startsAt: now.plus({ hours: 1 }),
    })
    await assert.rejects(
      () => taxes.saveRate(taxClass.id, { endsAt: null }, first.id),
      'Active tax rate schedules cannot overlap'
    )
    await taxes.saveRate(taxClass.id, { isActive: false }, second.id)
    await taxes.saveRate(taxClass.id, { endsAt: null }, first.id)
    await assert.rejects(
      () => taxes.saveRate(taxClass.id, { endsAt: now.minus({ days: 1 }) }, first.id),
      'Tax rate end must follow its start'
    )
    await taxes.removeClass(taxClass.id)
  }).skip(!enabled)
  test('checkout quotes calculate current tax and delivery, enforce thresholds and never create holds or orders', async ({
    assert,
  }) => {
    const setup = await fixture()
    const taxClass = await taxes.saveClass({ name: 'Configured', code: `TAX-${setup.suffix}` })
    const rate = await taxes.saveRate(taxClass.id, {
      name: 'Test rate',
      rateBps: 500,
      startsAt: DateTime.utc().minus({ days: 1 }),
    })
    await products.update(setup.product.id, { taxClassId: taxClass.id })
    const before = await Order.query().count('* as total').firstOrFail()
    const quote = await quotes.create(setup.owner, { areaId: setup.area.id })
    assert.equal(quote.subtotal, '10000')
    assert.equal(quote.tax, '500')
    assert.equal(quote.includedTax, '0')
    assert.equal(quote.deliveryFee, '500')
    assert.equal(quote.total, '11000')
    assert.equal(quote.remainingForFreeDelivery, '5000')
    await carts.update(setup.owner, setup.cart.items[0].id, 3)
    const free = await quotes.create(setup.owner, { areaId: setup.area.id })
    assert.equal(free.total, '15750')
    assert.equal(free.deliveryFee, '0')
    await taxes.saveRate(taxClass.id, { inclusive: true }, rate.id)
    const inclusive = await quotes.create(setup.owner, { areaId: setup.area.id })
    assert.equal(inclusive.total, '15000')
    assert.equal(inclusive.tax, '0')
    assert.equal(inclusive.includedTax, '714')
    const after = await Order.query().count('* as total').firstOrFail()
    assert.equal(after.$extras.total, before.$extras.total)
    const inventory = await ProductVariant.findOrFail(setup.variant.id)
    assert.equal(inventory.stockQty, 20)
    assert.equal(inventory.reservedQty, 0)
    await taxes.saveRate(taxClass.id, { isActive: false }, rate.id)
    await assert.rejects(
      () => quotes.create(setup.owner, { areaId: setup.area.id }),
      'Tax configuration needs review'
    )
    await assert.rejects(
      () => taxes.removeClass(taxClass.id),
      'Remove product references before deleting this tax class'
    )
  }).skip(!enabled)
  test('quotes enforce address ownership, require a usable cart and fail on amount overflow', async ({
    assert,
  }) => {
    const setup = await fixture()
    const customer = await user()
    const other = await user()
    const saved = await addresses.save(customer.id, addressInput(setup.area.id))
    await carts.add({ userId: customer.id }, setup.variant.id, 1)
    const own = await quotes.create({ userId: customer.id }, { addressId: saved.id })
    assert.equal(own.addressId, saved.id)
    await assert.rejects(
      () => quotes.create({ userId: other.id }, { addressId: saved.id }),
      'Address not found'
    )
    await assert.rejects(
      () => quotes.create(setup.owner, { addressId: saved.id }),
      'Sign in to use a saved address'
    )
    await assert.rejects(
      () => quotes.create(setup.owner, {}),
      'Choose exactly one saved address, delivery area or delivery rate'
    )
    const rateQuote = await quotes.create(setup.owner, { zoneId: setup.zone.id })
    assert.isNull(rateQuote.areaId)
    assert.equal(rateQuote.zoneId, setup.zone.id)
    await assert.rejects(
      () => quotes.create(setup.owner, { areaId: setup.area.id, addressId: saved.id }),
      'Choose exactly one saved address, delivery area or delivery rate'
    )
    await quotes.create(setup.owner, { areaId: setup.area.id })
    await products.updateVariant(setup.product.id, setup.variant.id, { price: '9007199254740991' })
    await assert.rejects(
      () => quotes.create(setup.owner, { areaId: setup.area.id }),
      'Order amount exceeds the supported limit'
    )
    await setup.variant.merge({ stockQty: 1 }).save()
    await assert.rejects(
      () => quotes.create(setup.owner, { areaId: setup.area.id }),
      'Review unavailable products and quantities in your cart'
    )
    await carts.clear(setup.owner)
    await assert.rejects(
      () => quotes.create(setup.owner, { areaId: setup.area.id }),
      'Add products before requesting a quote'
    )
  }).skip(!enabled)
  test('address and quote controllers use real customer sessions, CSRF and safe transformers', async ({
    assert,
  }) => {
    const setup = await fixture()
    const customer = await user()
    const login = await sessionRequest(async (ctx) => {
      await ctx.auth.use('customer').login(customer)
    })
    const sessionId = login.session.sessionId
    const token = login.request.csrfToken
    const response = await sessionRequest(
      (ctx) =>
        new AuthMiddleware().handle(ctx, () => new AddressesController().store(ctx), {
          guard: 'customer',
        }),
      { method: 'POST', sessionId, token, body: { ...addressInput(setup.area.id), userId: 999 } }
    )
    assert.equal(response.response.getStatus(), 201)
    const body = response.response.getBody() as {
      data: { address: { id: number; phone: string; isDefault: boolean } }
    }
    assert.isTrue(body.data.address.isDefault)
    assert.notProperty(body.data.address, 'userId')
    await carts.add({ userId: customer.id }, setup.variant.id, 1)
    const quoted = await sessionRequest((ctx) => new QuoteController().store(ctx), {
      method: 'POST',
      sessionId,
      token,
      body: { addressId: body.data.address.id, total: '1', userId: 999 },
    })
    assert.equal(
      (quoted.response.getBody() as { data: { quote: { total: string } } }).data.quote.total,
      '5500'
    )
    await assert.rejects(() =>
      sessionRequest((ctx) => new AddressesController().store(ctx), {
        method: 'POST',
        sessionId,
        body: addressInput(setup.area.id),
      })
    )
    const denied = await sessionRequest(async (ctx) => {
      await assert.rejects(() =>
        new AuthMiddleware().handle(ctx, () => new AddressesController().index(ctx), {
          guard: 'customer',
        })
      )
    })
    assert.exists(denied)
  }).skip(!enabled)
  test('admin delivery writes require the correct grant and public recommendations exclude hidden products and self', async ({
    assert,
  }) => {
    const setup = await fixture()
    const admin = await Admin.create({
      fullName: 'Staff',
      email: `${randomUUID()}@staff.invalid`,
      password: 'staff-password',
      status: 'active',
      isSuperAdmin: false,
    })
    const login = await sessionRequest(async (ctx) => {
      await ctx.auth.use('admin').login(admin)
    })
    await sessionRequest(
      async (ctx) => {
        await new AuthMiddleware().handle(
          ctx,
          async () => {
            await assert.rejects(
              () =>
                new PermissionMiddleware().handle(
                  ctx,
                  () => new DeliveryController().storeZone(ctx),
                  { permission: 'delivery_zone.create' }
                ),
              'This action is not permitted'
            )
          },
          { guard: 'admin' }
        )
      },
      { sessionId: login.session.sessionId }
    )
    const other = await products.create(
      await createProductValidator.validate({
        name: 'Related',
        slug: `related-${setup.suffix.toLowerCase()}`,
        categoryId: setup.category.id,
        variants: [{ sku: `RELATED-${setup.suffix}`, price: '1000' }],
      })
    )
    const empty = await products.recommendations(setup.product.slug)
    assert.lengthOf(empty, 0)
    await products.update(other.id, { status: 'published' })
    const related = await products.recommendations(setup.product.slug, 1)
    assert.deepEqual(
      related.map((row) => row.id),
      [other.id]
    )
    const rendered = await sessionRequest((ctx) => new ProductsController().recommendations(ctx), {
      params: { slug: setup.product.slug },
      url: `/api/v1/products/${setup.product.slug}/recommendations?limit=1`,
    })
    const body = rendered.response.getBody() as {
      data: { products: { id: number; variants: object[] }[] }
    }
    assert.equal(body.data.products[0].id, other.id)
    assert.notProperty(body.data.products[0].variants[0], 'costPrice')
    await Product.query().where('id', other.id).update({ status: 'unpublished' })
    const hidden = await products.recommendations(setup.product.slug)
    assert.lengthOf(hidden, 0)
  }).skip(!enabled)
})

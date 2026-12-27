import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import User from '#models/user'
import Admin from '#models/admin'
import Order from '#models/order'
import OrderItem from '#models/order_item'
import Review from '#models/review'
import ProductVariant from '#models/product_variant'
import Permission from '#models/permission'
import Role from '#models/role'
import SearchEvent from '#models/search_event'
import SupportTicket from '#models/support_ticket'
import ProductsService from '../../app/modules/catalog/products_service.js'
import CategoriesService from '../../app/modules/catalog/categories_service.js'
import AttributesService from '../../app/modules/catalog/attributes_service.js'
import ReviewsService from '../../app/modules/reviews/reviews_service.js'
import ReviewsController from '../../app/modules/reviews/reviews_controller.js'
import SupportService from '../../app/modules/support/support_service.js'
import SupportController from '../../app/modules/support/support_controller.js'
import AdministrationService from '../../app/modules/accounts/administration_service.js'
import AdministrationController from '../../app/modules/accounts/administration_controller.js'
import PermissionsService from '../../app/modules/accounts/permissions_service.js'
import DiscoveryService from '../../app/modules/discovery/discovery_service.js'
import { createProductValidator } from '#validators/catalog'
import { sha256 } from '../../app/modules/orders/commerce_rules.js'
import { sessionRequest } from '../helpers/session_request.js'
import AuthMiddleware from '#middleware/auth_middleware'
import PermissionMiddleware from '#middleware/permission_middleware'

const enabled = process.env.RUN_DB_TESTS === 'true'
if (
  enabled &&
  (env.get('NODE_ENV') !== 'test' || !env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3'))
)
  throw new Error('Engagement tests require an isolated SQLite test database')
const products = new ProductsService()
const reviews = new ReviewsService()
const support = new SupportService()
const administration = new AdministrationService()
const discovery = new DiscoveryService()
async function customer() {
  return User.create({
    fullName: 'Private Buyer',
    email: `${randomUUID()}@buyer.invalid`,
    password: 'buyer-password',
    status: 'active',
  })
}
async function admin(superadmin = true) {
  return Admin.create({
    fullName: 'Private Staff',
    email: `${randomUUID()}@staff.invalid`,
    password: 'staff-password',
    status: 'active',
    isSuperAdmin: superadmin,
  })
}
async function fixture(categoryId?: number) {
  const suffix = randomUUID()
  const category = categoryId
    ? null
    : await new CategoriesService().create({ name: 'Category', slug: `category-${suffix}` })
  const product = await products.create(
    await createProductValidator.validate({
      name: 'Searchable Shirt',
      slug: `product-${suffix}`,
      categoryId: categoryId ?? category!.id,
      variants: [{ sku: `SHIRT-${suffix}`, price: '1000', optionSignature: 'default' }],
    })
  )
  await products.update(product.id, { status: 'published' })
  const variant = await ProductVariant.findOrFail(product.variants[0].id)
  await variant.merge({ stockQty: 100 }).save()
  return { product, variant, suffix, categoryId: product.categoryId }
}
async function purchase(
  setup: Awaited<ReturnType<typeof fixture>>,
  userId: number | null,
  status = 'delivered',
  quantity = 1
) {
  const uuid = randomUUID()
  const order = await Order.create({
    publicId: uuid,
    orderNo: `CS-${uuid}`,
    userId,
    accessTokenHash: sha256(randomUUID()),
    contactSnapshot: {},
    shippingSnapshot: {},
    deliverySnapshot: {},
    paymentInstructionsSnapshot: {},
    reservationPolicySnapshot: {},
    subtotal: String(1000 * quantity),
    discount: '0',
    deliveryFee: '0',
    tax: '0',
    total: String(1000 * quantity),
    status,
    paymentStatus: 'unpaid',
    placedAt: DateTime.utc().minus({ days: 1 }),
    reservationExpiresAt: DateTime.utc().plus({ days: 1 }),
  })
  const item = await OrderItem.create({
    orderId: order.id,
    variantId: setup.variant.id,
    productId: setup.product.id,
    productName: setup.product.name,
    sku: setup.variant.sku,
    optionsSnapshot: [],
    unitPrice: '1000',
    quantity,
    discount: '0',
    tax: '0',
    taxSnapshot: {},
    lineTotal: String(1000 * quantity),
  })
  return { order, item }
}

test.group('Reviews, support, staff administration and discovery', (group) => {
  group.setup(async () => {
    if (enabled) await testUtils.boot()
  })
  group.each.setup(async () => {
    if (enabled) await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })
  test('reviews require delivered ownership, deduplicate purchases and reset edits to pending', async ({
    assert,
  }) => {
    const setup = await fixture()
    const buyer = await customer()
    const other = await customer()
    const staff = await admin()
    const delivered = await purchase(setup, buyer.id)
    const pending = await purchase(setup, buyer.id, 'confirmed')
    await assert.rejects(
      () => reviews.create(other.id, { orderItemId: delivered.item.id, rating: 5, body: 'Stolen' }),
      'Order item not found'
    )
    await assert.rejects(
      () =>
        reviews.create(buyer.id, { orderItemId: pending.item.id, rating: 5, body: 'Too early' }),
      'Reviews require a delivered purchase'
    )
    const review = await reviews.create(buyer.id, {
      orderItemId: delivered.item.id,
      rating: 5,
      body: 'Good quality',
    })
    assert.equal(review.status, 'pending')
    const hidden = await reviews.publicList(setup.product.slug, {})
    assert.lengthOf(hidden.all(), 0)
    await assert.rejects(
      () =>
        reviews.create(buyer.id, { orderItemId: delivered.item.id, rating: 4, body: 'Duplicate' }),
      'This purchase already has a review'
    )
    await reviews.moderate(staff.id, review.id, 'approved', 'Meets guidelines')
    const summary = await reviews.summary(setup.product.slug)
    assert.equal(summary.count, 1)
    assert.equal(summary.averageRating, 5)
    await assert.rejects(
      () => reviews.update(other.id, review.id, { rating: 1 }),
      'Review not found'
    )
    await reviews.update(buyer.id, review.id, { body: 'Updated opinion', rating: 4 })
    const updated = await Review.findOrFail(review.id)
    assert.equal(updated.status, 'pending')
    assert.isNull(updated.moderatedBy)
    const removed = await reviews.summary(setup.product.slug)
    assert.equal(removed.count, 0)
  }).skip(!enabled)
  test('review reporting is idempotent and resolving a report hides the review atomically', async ({
    assert,
  }) => {
    const setup = await fixture()
    const buyer = await customer()
    const reporter = await customer()
    const staff = await admin()
    const limited = await admin(false)
    const delivered = await purchase(setup, buyer.id)
    const review = await reviews.create(buyer.id, {
      orderItemId: delivered.item.id,
      rating: 2,
      body: 'A review',
    })
    await reviews.moderate(staff.id, review.id, 'approved', 'Accept')
    const report = await reviews.report(reporter.id, review.id, 'Abusive content')
    const repeated = await reviews.report(reporter.id, review.id, 'Repeated')
    assert.equal(report.id, repeated.id)
    await assert.rejects(
      () => reviews.decideReport(limited.id, report.id, 'resolved', 'Reviewed'),
      'This action is not permitted'
    )
    await reviews.decideReport(staff.id, report.id, 'resolved', 'Violates guidelines')
    const stored = await Review.findOrFail(review.id)
    assert.equal(stored.status, 'rejected')
    const resolved = await reviews.decideReport(staff.id, report.id, 'resolved', 'Repeat')
    assert.equal(resolved.status, 'resolved')
    await assert.rejects(
      () => reviews.decideReport(staff.id, report.id, 'dismissed', 'Conflict'),
      'This report was already reviewed'
    )
  }).skip(!enabled)
  test('guest ticket tokens are hashed, UUIDs alone grant no access and internal notes stay private', async ({
    assert,
  }) => {
    const staff = await admin()
    const created = await support.create(undefined, {
      subject: 'Complaint',
      body: 'My package needs attention',
      contact: { name: 'Guest', email: 'guest@example.invalid' },
    })
    assert.match(created.accessCredential!, /^[a-f0-9]{64}$/)
    const stored = await SupportTicket.findOrFail(created.ticket.id)
    assert.notInclude(JSON.stringify(stored.contactSnapshot), created.accessCredential!)
    await assert.rejects(
      () => support.ticket(created.ticket.publicId, {}),
      'Support ticket not found'
    )
    await assert.rejects(
      () => support.ticket(created.ticket.publicId, { credential: 'wrong' }),
      'Support ticket not found'
    )
    const identity = { credential: created.accessCredential! }
    const read = await support.ticket(created.ticket.publicId, identity)
    assert.equal(read.publicId, created.ticket.publicId)
    await support.adminReply(staff.id, read.publicId, 'Private staff note', true)
    await support.adminReply(staff.id, read.publicId, 'Customer-visible reply')
    const messages = await support.messages(read.publicId, identity)
    assert.lengthOf(messages.all(), 2)
    assert.notInclude(
      JSON.stringify(messages.all().map((message) => message.body)),
      'Private staff note'
    )
    const all = await support.messages(read.publicId, {}, 1, 20, true)
    assert.lengthOf(all.all(), 3)
    await support.update(staff.id, read.publicId, { status: 'closed', assignedTo: staff.id })
    await support.reply(read.publicId, identity, 'Still unresolved')
    const reopened = await support.ticket(read.publicId, identity)
    assert.equal(reopened.status, 'open')
    assert.isNull(reopened.closedAt)
  }).skip(!enabled)
  test('support enforces customer ownership and order linking and rejects unprivileged assignees', async ({
    assert,
  }) => {
    const setup = await fixture()
    const buyer = await customer()
    const other = await customer()
    const staff = await admin()
    const limited = await admin(false)
    const order = await purchase(setup, buyer.id)
    await assert.rejects(
      () =>
        support.create(other.id, {
          subject: 'Wrong order',
          body: 'No access',
          orderId: order.order.id,
        }),
      'Order not found'
    )
    const ticket = await support.create(buyer.id, {
      subject: 'Order complaint',
      body: 'Please help',
      orderId: order.order.id,
      contact: { name: 'Forged', email: 'forged@example.invalid' },
    })
    assert.isNull(ticket.accessCredential)
    await assert.rejects(
      () => support.ticket(ticket.ticket.publicId, { userId: other.id }),
      'Support ticket not found'
    )
    await assert.rejects(
      () => support.update(staff.id, ticket.ticket.publicId, { assignedTo: limited.id }),
      'This action is not permitted'
    )
    await assert.rejects(
      () => support.create(undefined, { subject: 'Missing contact', body: 'Anonymous' }),
      'Guests must provide contact details'
    )
    const own = await support.list({}, buyer.id)
    assert.equal(own.getMeta().total, 1)
    assert.notInclude(JSON.stringify(ticket.ticket.contactSnapshot), 'forged@example.invalid')
  }).skip(!enabled)
  test('staff administration preserves the last owner and custom roles cannot elevate non-owners', async ({
    assert,
  }) => {
    const owner = await admin()
    const limited = await admin(false)
    const existingOwners = await Admin.query()
      .where('is_super_admin', true)
      .where('status', 'active')
      .whereNull('deleted_at')
      .whereNot('id', owner.id)
    for (const other of existingOwners) await other.merge({ status: 'suspended' }).save()
    await assert.rejects(
      () => administration.updateStaff(owner.id, owner.id, { isSuperAdmin: false }),
      'Keep at least one active superadmin'
    )
    await assert.rejects(
      () => administration.updateStaff(owner.id, owner.id, { status: 'suspended' }),
      'Keep at least one active superadmin'
    )
    await assert.rejects(
      () => administration.updateStaff(owner.id, owner.id, {}, true),
      'A signed-in admin cannot delete their own account'
    )
    const role = await administration.saveRole(owner.id, {
      name: 'Custom support',
      slug: `custom-${randomUUID()}`,
    })
    const permission = await Permission.firstOrCreate(
      { key: 'support_message.reply' },
      { module: 'support' }
    )
    await administration.assignPermissions(owner.id, role.id, [permission.id])
    await administration.assignRoles(owner.id, limited.id, [role.id])
    const rights = new PermissionsService()
    await rights.require(limited, 'support_message.reply')
    await assert.rejects(
      () => rights.require(limited, 'support_ticket.update'),
      'This action is not permitted'
    )
    await administration.assignPermissions(owner.id, role.id, [])
    await assert.rejects(
      () => rights.require(limited, 'support_message.reply'),
      'This action is not permitted'
    )
    await assert.rejects(
      () => administration.removeRole(owner.id, role.id),
      'Remove staff assignments before deleting this role'
    )
    await assert.rejects(
      () => administration.saveRole(limited.id, { name: 'Escalation', slug: 'escalation' }),
      'An active superadmin is required'
    )
    const system = await Role.create({
      name: 'Fixture system',
      slug: `system-${randomUUID()}`,
      isSystem: true,
    })
    await assert.rejects(
      () => administration.assignPermissions(owner.id, system.id, []),
      'System roles cannot be changed'
    )
    await administration.assignRoles(owner.id, limited.id, [])
    await administration.removeRole(owner.id, role.id)
    const created = await administration.createStaff(owner.id, {
      fullName: 'New staff',
      email: `${randomUUID()}@new.invalid`,
      password: 'long-private-password',
    })
    assert.isFalse(created.isSuperAdmin)
    assert.notEqual(created.password, 'long-private-password')
    await administration.updateStaff(owner.id, created.id, {}, true)
    const deleted = await Admin.findOrFail(created.id)
    assert.isNotNull(deleted.deletedAt)
    assert.equal(deleted.status, 'suspended')
  }).skip(!enabled)
  test('curated relationships preserve order, filter hidden products and take recommendation priority', async ({
    assert,
  }) => {
    const source = await fixture()
    const first = await fixture(source.categoryId)
    const second = await fixture()
    await discovery.replace(source.product.id, 'related', [second.product.id, first.product.id])
    const related = await products.recommendations(source.product.slug, 2)
    assert.deepEqual(
      related.map((product) => product.id),
      [second.product.id, first.product.id]
    )
    await discovery.replace(source.product.id, 'frequently_bought_together', [
      first.product.id,
      second.product.id,
    ])
    await products.update(first.product.id, { status: 'unpublished' })
    const together = await discovery.frequentlyTogether(source.product.slug)
    assert.deepEqual(
      together.map((product) => product.id),
      [second.product.id]
    )
    await assert.rejects(
      () => discovery.replace(source.product.id, 'related', [source.product.id]),
      'A product cannot recommend itself'
    )
    await assert.rejects(
      () => discovery.replace(source.product.id, 'related', [999999]),
      'Product IDs must exist and be unique'
    )
    const unchanged = await discovery.relationships(source.product.id, 'related')
    assert.deepEqual(unchanged, [second.product.id, first.product.id])
  }).skip(!enabled)
  test('best sellers and rating filters use delivered orders and approved reviews only', async ({
    assert,
  }) => {
    const setup = await fixture()
    const other = await fixture(setup.categoryId)
    const buyer = await customer()
    const staff = await admin()
    const delivered = await purchase(setup, buyer.id, 'delivered', 3)
    await purchase(other, buyer.id, 'confirmed', 100)
    const visibleSource = await products.show(setup.product.slug)
    const best = await products.list({
      category: visibleSource.category.slug,
      sort: 'best_selling',
    })
    assert.deepEqual(
      best.all().map((product) => product.id),
      [setup.product.id]
    )
    const review = await reviews.create(buyer.id, {
      orderItemId: delivered.item.id,
      rating: 5,
      body: 'Excellent',
    })
    const noRatings = await products.list({ minRating: 4, q: setup.suffix })
    assert.lengthOf(noRatings.all(), 0)
    await reviews.moderate(staff.id, review.id, 'approved', 'Accept')
    const rated = await products.list({ minRating: 4, sort: 'rating_desc', q: setup.suffix })
    assert.deepEqual(
      rated.all().map((product) => product.id),
      [setup.product.id]
    )
  }).skip(!enabled)
  test('option, price and stock filters must match the same active variant', async ({ assert }) => {
    const setup = await fixture()
    const attributes = new AttributesService()
    const color = await attributes.create({ name: 'Color', slug: `color-${setup.suffix}` })
    const red = await attributes.value(color.id, { value: 'Red' })
    const blue = await attributes.value(color.id, { value: 'Blue' })
    await attributes.assign(setup.product.id, [red.id, blue.id])
    await attributes.assign(setup.product.id, [red.id], setup.variant.id)
    const other = await products.createVariant(setup.product.id, {
      sku: `BLUE-${setup.suffix}`.toUpperCase(),
      price: '500',
      optionSignature: 'blue',
    })
    await attributes.assign(setup.product.id, [blue.id], other.id)
    const noMatch = await products.list({
      attributeValueIds: [red.id],
      maxPrice: '500',
      q: setup.suffix,
    })
    assert.lengthOf(noMatch.all(), 0)
    const match = await products.list({
      attributeValueIds: [blue.id],
      maxPrice: '500',
      q: setup.suffix,
    })
    assert.lengthOf(match.all(), 1)
    const unavailable = await products.list({
      attributeValueIds: [blue.id],
      inStock: true,
      q: setup.suffix,
    })
    assert.lengthOf(unavailable.all(), 0)
    const unknown = await products.list({ attributeValueIds: [999999], q: setup.suffix })
    assert.lengthOf(unknown.all(), 0)
  }).skip(!enabled)
  test('search metrics require consent, compute real counts and deduplicate event IDs', async ({
    assert,
  }) => {
    const setup = await fixture()
    const unconsented = randomUUID()
    await discovery.search({ q: setup.suffix, eventId: unconsented })
    assert.isNull(await SearchEvent.findBy('eventId', unconsented))
    const eventId = randomUUID()
    await discovery.search({ q: setup.suffix, consent: true, eventId })
    await discovery.search({ q: setup.suffix, consent: true, eventId })
    const events = await SearchEvent.query().where('event_id', eventId)
    assert.lengthOf(events, 1)
    assert.equal(events[0].resultCount, 1)
    assert.isNull(events[0].sessionHash)
    await assert.rejects(
      () => discovery.search({ q: 'a-different-term', consent: true, eventId }),
      'This event ID was used for a different search'
    )
    const privateId = randomUUID()
    await discovery.search({ q: 'person@example.com', consent: true, eventId: privateId })
    assert.isNull(await SearchEvent.findBy('eventId', privateId))
    const missing = randomUUID()
    await discovery.search({ q: `missing-${setup.suffix}`, consent: true, eventId: missing })
    const zero = await SearchEvent.findByOrFail('eventId', missing)
    assert.equal(zero.resultCount, 0)
    const metrics = await discovery.metrics()
    assert.isAtLeast(metrics.noResultsSearches, 1)
  }).skip(!enabled)
  test('public review/support controllers serialize private data safely and staff mutations require grants', async ({
    assert,
  }) => {
    const setup = await fixture()
    const buyer = await customer()
    const staff = await admin()
    const delivered = await purchase(setup, buyer.id)
    const review = await reviews.create(buyer.id, {
      orderItemId: delivered.item.id,
      rating: 5,
      body: 'Public review',
    })
    await reviews.moderate(staff.id, review.id, 'approved', 'Internal moderation note')
    const rendered = await sessionRequest((ctx) => new ReviewsController().index(ctx), {
      params: { slug: setup.product.slug },
    })
    const content = JSON.stringify(rendered.response.getBody())
    assert.notInclude(content, buyer.email!)
    assert.notInclude(content, 'Internal moderation note')
    assert.notInclude(content, 'orderItemId')
    const ticket = await support.create(undefined, {
      subject: 'Guest',
      body: 'Help',
      contact: { name: 'Guest', email: 'guest@example.invalid' },
    })
    const reply = await sessionRequest((ctx) => new SupportController().show(ctx), {
      params: { publicId: ticket.ticket.publicId },
      headers: { 'x-ticket-token': ticket.accessCredential! },
    })
    assert.notInclude(JSON.stringify(reply.response.getBody()), ticket.accessCredential!)
    await assert.rejects(
      () =>
        sessionRequest((ctx) => new SupportController().show(ctx), {
          params: { publicId: ticket.ticket.publicId },
        }),
      'Support ticket not found'
    )
    const limited = await admin(false)
    const login = await sessionRequest(async (ctx) => {
      await ctx.auth.use('admin').login(limited)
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
                  () => new AdministrationController().staff(ctx),
                  { permission: 'staff.view' }
                ),
              'This action is not permitted'
            )
          },
          { guard: 'admin' }
        )
      },
      { sessionId: login.session.sessionId }
    )
  }).skip(!enabled)
})

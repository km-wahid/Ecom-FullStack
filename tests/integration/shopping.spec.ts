import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, writeFile, rm, stat, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { MultipartFileFactory } from '@adonisjs/bodyparser/factories'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import User from '#models/user'
import Admin from '#models/admin'
import Cart from '#models/cart'
import ProductImage from '#models/product_image'
import ProductVariant from '#models/product_variant'
import ProductAttributeValue from '#models/product_attribute_value'
import { createProductValidator } from '#validators/catalog'
import CategoriesService from '../../app/modules/catalog/categories_service.js'
import ProductsService from '../../app/modules/catalog/products_service.js'
import ImagesService, { imageDirectory } from '../../app/modules/catalog/images_service.js'
import AttributesService from '../../app/modules/catalog/attributes_service.js'
import CollectionsService from '../../app/modules/catalog/collections_service.js'
import CartService, { guestHash } from '../../app/modules/shopping/cart_service.js'
import SavedProductsService from '../../app/modules/shopping/saved_products_service.js'
import CartController from '../../app/modules/shopping/cart_controller.js'
import SavedProductsController from '../../app/modules/shopping/saved_products_controller.js'
import AccountsController from '../../app/modules/accounts/accounts_controller.js'
import AuthMiddleware from '#middleware/auth_middleware'
import { sessionRequest } from '../helpers/session_request.js'
import { guestCartCookie } from '../../app/modules/shopping/cart_identity.js'

const enabled = process.env.RUN_DB_TESTS === 'true'
if (
  enabled &&
  (env.get('NODE_ENV') !== 'test' || !env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3'))
)
  throw new Error('Shopping tests require an isolated SQLite test database')
const products = new ProductsService()
const carts = new CartService()
async function fixture() {
  const suffix = randomUUID()
  const category = await new CategoriesService().create({
    name: 'Shopping',
    slug: `shopping-${suffix}`,
  })
  const product = await products.create(
    await createProductValidator.validate({
      name: 'Product',
      slug: `product-${suffix}`,
      categoryId: category.id,
      variants: [{ sku: `SHOP-${suffix}`, price: '999', minPurchaseQty: 1, maxPurchaseQty: 5 }],
    })
  )
  await products.update(product.id, { status: 'published' })
  const variant = await ProductVariant.findOrFail(product.variants[0].id)
  await variant.merge({ stockQty: 10, reservedQty: 2 }).save()
  return { product, variant, suffix }
}
async function user() {
  return User.create({
    fullName: 'Buyer',
    email: `${randomUUID()}@example.invalid`,
    password: 'private-password',
    status: 'active',
  })
}
const guest = () => ({ guestToken: randomBytes(32).toString('hex') })
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aNC0AAAAASUVORK5CYII=',
  'base64'
)

test.group('Merchandising and shopping database behavior', (group) => {
  group.setup(async () => {
    if (enabled) await testUtils.boot()
  })
  group.each.setup(async () => {
    if (enabled) await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })

  test('local media ordering is atomic, scoped to the product, private on drafts and cleaned on failure', async ({
    assert,
  }) => {
    const first = await fixture()
    const other = await fixture()
    const directory = await mkdtemp(join(tmpdir(), 'chinashop-uploads-'))
    const service = new ImagesService()
    const uploaded: ProductImage[] = []
    async function file() {
      const path = join(directory, `${randomUUID()}.png`)
      await writeFile(path, png)
      const upload = new MultipartFileFactory()
        .merge({ size: png.length, extname: 'png', type: 'image', subtype: 'png' })
        .create({ size: '5mb', extnames: ['png', 'jpg', 'webp'] })
      upload.tmpPath = path
      upload.state = 'consumed'
      return upload
    }
    try {
      const a = await service.upload(first.product.id, await file(), 'First', first.variant.id)
      uploaded.push(a)
      const b = await service.upload(first.product.id, await file(), 'Second')
      uploaded.push(b)
      const foreign = await service.upload(other.product.id, await file(), 'Foreign')
      uploaded.push(foreign)
      const orderedImages1 = await service.reorder(first.product.id, [b.id, a.id])
      assert.deepEqual(
        orderedImages1.map((row) => row.id),
        [b.id, a.id]
      )
      await assert.rejects(
        () => service.reorder(first.product.id, [a.id, foreign.id]),
        'Supply every image ID exactly once'
      )
      const productSnapshot1 = await products.show(first.product.slug)
      assert.deepEqual(
        productSnapshot1.images.map((row) => row.id),
        [b.id, a.id]
      )
      await assert.rejects(
        () => service.update(first.product.id, foreign.id, { altText: 'Wrong owner' }),
        'Image not found'
      )
      const storedFiles1 = await readdir(imageDirectory())
      const before = storedFiles1.sort()
      const invalidFile = await file()
      await assert.rejects(
        () => service.upload(first.product.id, invalidFile, 'Wrong variant', other.variant.id),
        'Variant not found'
      )
      const storedFiles2 = await readdir(imageDirectory())
      assert.deepEqual(storedFiles2.sort(), before)
      const content = await service.content(first.product.id, a.id)
      assert.equal(content.mime, 'image/png')
      const fileInfo1 = await stat(content.path)
      assert.equal(fileInfo1.size, png.length)
      await products.update(first.product.id, { status: 'unpublished' })
      await assert.rejects(() => service.content(first.product.id, a.id), 'Image not found')
      const imageContent1 = await service.content(first.product.id, a.id, true)
      assert.equal(imageContent1.mime, 'image/png')
      await service.remove(first.product.id, b.id)
      const imageRecord1 = await ProductImage.findOrFail(a.id)
      assert.equal(imageRecord1.sortOrder, 0)
    } finally {
      for (const image of uploaded)
        await rm(join(imageDirectory(), image.objectKey), { force: true })
      await rm(directory, { recursive: true, force: true })
    }
  }).skip(!enabled)

  test('attribute declarations protect variant combinations, ownership and referenced values', async ({
    assert,
  }) => {
    const { product, variant, suffix } = await fixture()
    const attrs = new AttributesService()
    const color = await attrs.create({ name: 'Color', slug: `color-${suffix}` })
    const red = await attrs.value(color.id, { value: 'Red' })
    const blue = await attrs.value(color.id, { value: 'Blue' })
    await attrs.assign(product.id, [red.id, blue.id])
    await variant.merge({ reservedQty: 0 }).save()
    await attrs.assign(product.id, [red.id], variant.id)
    const productSnapshot2 = await products.show(product.slug)
    assert.equal(productSnapshot2.variants[0].attributeValues[0].attributeValue.value, 'Red')
    await assert.rejects(
      () => attrs.assign(product.id, [blue.id]),
      'Variant options still use a value being removed'
    )
    assert.lengthOf(await ProductAttributeValue.query().where('product_id', product.id), 2)
    await assert.rejects(
      () => attrs.assign(product.id, [red.id, blue.id], variant.id),
      'A variant accepts one value per attribute'
    )
    await assert.rejects(
      () => attrs.removeValue(color.id, red.id),
      'Remove product and variant assignments first'
    )
    const second = await products.createVariant(product.id, {
      sku: `SECOND-${suffix}`.toUpperCase(),
      price: '999',
      optionSignature: 'second',
    })
    await assert.rejects(
      () => attrs.assign(product.id, [red.id], second.id),
      'Another variant already uses these options'
    )
    await assert.rejects(
      () => products.updateVariant(product.id, variant.id, { optionSignature: 'fake' }),
      'Use the variant attributes endpoint to change assigned options'
    )
    await attrs.assign(product.id, [blue.id], second.id)
    await assert.rejects(() => attrs.assign(product.id, [red.id], 99999), 'Variant not found')
    const orderedValues1 = await attrs.reorder(color.id, [blue.id, red.id])
    assert.deepEqual(
      orderedValues1.map((row) => row.id),
      [blue.id, red.id]
    )
  }).skip(!enabled)

  test('collections keep curated order, filter publication and enforce scheduling and atomic membership', async ({
    assert,
  }) => {
    const first = await fixture()
    const second = await fixture()
    const collections = new CollectionsService()
    const collection = await collections.save({
      name: 'Featured',
      slug: `featured-${first.suffix}`,
      isActive: true,
      startsAt: DateTime.utc().minus({ hours: 1 }).setZone('Asia/Dhaka'),
      endsAt: DateTime.utc().plus({ hours: 1 }).setZone('Asia/Dhaka'),
    })
    await collections.replace(collection.id, [second.product.id, first.product.id])
    const collectionSnapshot1 = await collections.show(collection.slug)
    assert.deepEqual(
      collectionSnapshot1.products.map((row) => row.id),
      [second.product.id, first.product.id]
    )
    await assert.rejects(
      () => collections.replace(collection.id, [999999]),
      'Product IDs must exist and be unique'
    )
    const collectionSnapshot2 = await collections.show(collection.slug)
    assert.lengthOf(collectionSnapshot2.products, 2)
    await products.update(second.product.id, { status: 'unpublished' })
    const collectionSnapshot3 = await collections.show(collection.slug)
    assert.deepEqual(
      collectionSnapshot3.products.map((row) => row.id),
      [first.product.id]
    )
    await assert.rejects(
      () =>
        collections.save(
          { startsAt: DateTime.utc(), endsAt: DateTime.utc().minus({ days: 1 }) },
          collection.id
        ),
      'Collection end must follow its start'
    )
    await collections.save(
      { startsAt: DateTime.utc().plus({ days: 1 }), endsAt: null },
      collection.id
    )
    await assert.rejects(() => collections.show(collection.slug), 'Collection not found')
    const collectionSnapshot4 = await collections.show(collection.id, true)
    assert.lengthOf(collectionSnapshot4.products, 2)
  }).skip(!enabled)

  test('carts enforce ownership and limits, refresh prices and never reserve stock', async ({
    assert,
  }) => {
    const { product, variant } = await fixture()
    const first = guest()
    const second = guest()
    const cartSnapshot1 = await carts.view(first)
    assert.isFalse(cartSnapshot1.canCheckout)
    const cart = await carts.add(first, variant.id, 2)
    assert.equal(cart.subtotal, '1998')
    assert.isTrue(cart.canCheckout)
    const cartRecord1 = await Cart.findByOrFail('publicId', cart.publicId)
    assert.equal(cartRecord1.guestTokenHash, guestHash(first.guestToken))
    const variantRecord1 = await ProductVariant.findOrFail(variant.id)
    assert.equal(variantRecord1.reservedQty, 2)
    await assert.rejects(() => carts.update(second, cart.items[0].id, 1), 'Cart item not found')
    await assert.rejects(
      () => carts.add(first, variant.id, 7),
      'Requested quantity is unavailable or exceeds purchase limits'
    )
    const cartSnapshot2 = await carts.view(first)
    assert.equal(cartSnapshot2.items[0].quantity, 2)
    await products.updateVariant(product.id, variant.id, {
      salePrice: '500',
      saleStartsAt: DateTime.utc().minus({ hours: 1 }),
      saleEndsAt: DateTime.utc().plus({ hours: 1 }),
    })
    const cartSnapshot3 = await carts.view(first)
    assert.equal(cartSnapshot3.subtotal, '1000')
    await variant.merge({ stockQty: 3 }).save()
    const invalid = await carts.view(first)
    assert.equal(invalid.items[0].issue, 'INSUFFICIENT_STOCK')
    assert.isFalse(invalid.canCheckout)
    await variant.merge({ stockQty: 10 }).save()
    await products.updateVariant(product.id, variant.id, {
      price: '9007199254740991',
      salePrice: null,
    })
    const cartSnapshot4 = await carts.view(first)
    assert.equal(cartSnapshot4.subtotal, '18014398509481982')
    await products.update(product.id, { status: 'unpublished' })
    const cartSnapshot5 = await carts.view(first)
    assert.equal(cartSnapshot5.items[0].issue, 'PRODUCT_UNAVAILABLE')
    await carts.update(first, cart.items[0].id)
    const cartSnapshot6 = await carts.view(first)
    assert.lengthOf(cartSnapshot6.items, 0)
  }).skip(!enabled)

  test('guest cart merges once, reports quantity caps and customer carts expire safely', async ({
    assert,
  }) => {
    const { variant } = await fixture()
    const customer = await user()
    const owner = guest()
    await carts.add({ userId: customer.id }, variant.id, 3)
    await carts.add(owner, variant.id, 4)
    const adjustments = await carts.merge(customer.id, owner.guestToken)
    assert.deepEqual(adjustments, [])
    const cartSnapshot7 = await carts.view({ userId: customer.id })
    assert.equal(cartSnapshot7.items[0].quantity, 7)
    assert.deepEqual(await carts.merge(customer.id, owner.guestToken), [])
    const cartSnapshot8 = await carts.view(owner)
    assert.lengthOf(cartSnapshot8.items, 0)
    const active = await Cart.query()
      .where('user_id', customer.id)
      .where('status', 'active')
      .firstOrFail()
    await active.merge({ expiresAt: DateTime.utc().minus({ days: 1 }) }).save()
    const cartSnapshot9 = await carts.view({ userId: customer.id })
    assert.lengthOf(cartSnapshot9.items, 0)
    const cartSnapshot10 = await carts.add({ userId: customer.id }, variant.id, 1)
    assert.equal(cartSnapshot10.itemCount, 1)
    assert.lengthOf(await Cart.query().where('user_id', customer.id).where('status', 'active'), 1)
  }).skip(!enabled)

  test('wishlist merges are idempotent, ownership is isolated and browser history preserves order', async ({
    assert,
  }) => {
    const first = await fixture()
    const second = await fixture()
    const customer = await user()
    const other = await user()
    const saved = new SavedProductsService()
    await saved.add(customer.id, [first.product.id])
    await saved.add(customer.id, [first.product.id])
    assert.lengthOf(await saved.list(customer.id), 1)
    assert.lengthOf(await saved.list(other.id), 0)
    await saved.remove(other.id, first.product.id)
    assert.lengthOf(await saved.list(customer.id), 1)
    await saved.add(customer.id, [first.product.id, second.product.id, 999999], false)
    assert.lengthOf(await saved.list(customer.id), 2)
    const savedProducts1 = await saved.resolve([second.product.id, first.product.id])
    assert.deepEqual(
      savedProducts1.map((row) => row.id),
      [second.product.id, first.product.id]
    )
    await products.update(first.product.id, { status: 'unpublished' })
    assert.lengthOf(await saved.list(customer.id), 1)
    await assert.rejects(() => saved.add(customer.id, [first.product.id]), 'Product not found')
    await saved.remove(customer.id)
    assert.lengthOf(await saved.list(customer.id), 0)
  }).skip(!enabled)

  test('session API merges guest carts on login and never uses an admin session as customer identity', async ({
    assert,
  }) => {
    const { variant } = await fixture()
    const customer = await user()
    const owner = guest()
    await carts.add(owner, variant.id, 2)
    const csrf = await sessionRequest(async () => {})
    const login = await sessionRequest((ctx) => new AccountsController().login(ctx), {
      method: 'POST',
      sessionId: csrf.session.sessionId,
      token: csrf.request.csrfToken,
      cookies: { [guestCartCookie]: owner.guestToken },
      body: { email: customer.email, password: 'private-password' },
    })
    const cartSnapshot11 = await carts.view({ userId: customer.id })
    assert.lengthOf(cartSnapshot11.items, 1)
    const reply = await sessionRequest((ctx) => new CartController().show(ctx), {
      sessionId: login.session.sessionId,
    })
    const body = reply.response.getBody() as { data: { cart: { items: unknown[] } } }
    assert.lengthOf(body.data.cart.items, 1)
    assert.notInclude(JSON.stringify(body), owner.guestToken)
    assert.notInclude(JSON.stringify(body), 'guestTokenHash')
    const admin = await Admin.create({
      fullName: 'Staff',
      email: `${randomUUID()}@staff.invalid`,
      password: 'staff-password',
      status: 'active',
      isSuperAdmin: true,
    })
    const staff = await sessionRequest(async (ctx) => {
      await ctx.auth.use('admin').login(admin)
    })
    const empty = await sessionRequest((ctx) => new CartController().show(ctx), {
      sessionId: staff.session.sessionId,
    })
    assert.lengthOf(
      (empty.response.getBody() as { data: { cart: { items: unknown[] } } }).data.cart.items,
      0
    )
    await sessionRequest(
      async (ctx) => {
        await assert.rejects(() =>
          new AuthMiddleware().handle(ctx, () => new SavedProductsController().index(ctx), {
            guard: 'customer',
          })
        )
      },
      { sessionId: staff.session.sessionId }
    )
  }).skip(!enabled)
})

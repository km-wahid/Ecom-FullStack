import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import Admin from '#models/admin'
import Product from '#models/product'
import ProductVariant from '#models/product_variant'
import InventoryMovement from '#models/inventory_movement'
import AuthMiddleware from '#middleware/auth_middleware'
import PermissionMiddleware from '#middleware/permission_middleware'
import { createProductValidator, updateVariantValidator } from '#validators/catalog'
import CategoriesService from '../../app/modules/catalog/categories_service.js'
import BrandsService from '../../app/modules/catalog/brands_service.js'
import ProductsService from '../../app/modules/catalog/products_service.js'
import ProductsController from '../../app/modules/catalog/products_controller.js'
import CategoriesController from '../../app/modules/catalog/categories_controller.js'
import VariantsController from '../../app/modules/catalog/variants_controller.js'
import InventoryController from '../../app/modules/inventory/inventory_controller.js'
import type { HttpContext } from '@adonisjs/core/http'
import InventoryService from '../../app/modules/inventory/inventory_service.js'
import AccountsController from '../../app/modules/accounts/accounts_controller.js'
import { sessionRequest } from '../helpers/session_request.js'

const enabled = process.env.RUN_DB_TESTS === 'true'
const isolated =
  env.get('DB_CONNECTION', 'sqlite') === 'pg'
    ? env.get('DB_DATABASE')?.endsWith('_test')
    : env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3')
if (enabled && (env.get('NODE_ENV') !== 'test' || !isolated))
  throw new Error('Catalog tests require an isolated test database')

const categories = new CategoriesService()
const products = new ProductsService()
const brands = new BrandsService()
const inventory = new InventoryService()

async function fixture(price = '10000') {
  const suffix = randomUUID()
  const category = await categories.create({ name: 'Category', slug: `cat-${suffix}` })
  const input = await createProductValidator.validate({
    name: `Product ${suffix}`,
    slug: `product-${suffix}`,
    categoryId: category.id,
    variants: [{ sku: `sku-${suffix}`, price, costPrice: '100', optionSignature: 'default' }],
  })
  const product = await products.create(input)
  return { product, category, suffix, variant: product.variants[0] }
}
async function admin() {
  return Admin.create({
    fullName: 'Catalog staff',
    email: `${randomUUID()}@staff.invalid`,
    password: 'staff-password',
    status: 'active',
    isSuperAdmin: true,
  })
}

test.group('Catalog database behavior', (group) => {
  group.setup(async () => {
    if (enabled) await testUtils.boot()
  })
  group.each.setup(async () => {
    if (enabled) await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })

  test('taxonomy cycle protection, in-use deletion and atomic product creation', async ({
    assert,
  }) => {
    const { product, category, suffix } = await fixture()
    assert.isTrue(category.isVisible)
    assert.equal(product.status, 'draft')
    assert.lengthOf(product.variants, 1)
    assert.isNull(product.variants[0].salePrice)
    const child = await categories.create({
      name: 'Child',
      slug: `child-${suffix}`,
      parentId: category.id,
    })
    await assert.rejects(
      () => categories.update(category.id, { parentId: child.id }),
      'A category cannot descend from itself'
    )
    await assert.rejects(
      () => categories.remove(category.id),
      'Move child categories and products before deleting this category'
    )
    const invalid = await createProductValidator.validate({
      name: 'Atomic',
      slug: `atomic-${suffix}`,
      categoryId: category.id,
      variants: [
        { sku: `DUP-${suffix}`, price: '100' },
        { sku: `DUP-${suffix}`, price: '200', optionSignature: 'other' },
      ],
    })
    await assert.rejects(() => products.create(invalid))
    assert.isNull(await Product.findBy('slug', invalid.slug))
    await categories.remove(child.id)
    await assert.rejects(() => categories.show(child.slug), 'Category not found')
  }).skip(!enabled)

  test('public queries hide drafts, disabled brands/categories and deleted products', async ({
    assert,
  }) => {
    const { product, category, suffix } = await fixture()
    await assert.rejects(() => products.show(product.slug), 'Product not found')
    const published = await products.update(product.id, { status: 'published' })
    assert.isNotNull(published.publishedAt)
    const listed = await products.list({ category: category.slug })
    assert.deepEqual(
      listed.all().map((row) => row.id),
      [product.id]
    )
    await categories.update(category.id, { isVisible: false })
    await assert.rejects(() => products.show(product.slug))
    await categories.update(category.id, { isVisible: true })
    const brand = await brands.create({ name: 'Brand', slug: `brand-${suffix}` })
    assert.isTrue(brand.isActive)
    await products.update(product.id, { brandId: brand.id })
    await brands.remove(brand.id)
    await assert.rejects(() => products.show(product.slug))
    await brands.update(brand.id, { isActive: true })
    const visible = await products.show(product.slug)
    assert.equal(visible.id, product.id)
    await products.remove(product.id)
    await assert.rejects(() => products.show(product.slug))
    assert.exists(await Product.find(product.id))
  }).skip(!enabled)

  test('sale prices drive filtering/sorting and only available stock matches inStock', async ({
    assert,
  }) => {
    const { product, variant, category, suffix } = await fixture()
    await products.update(product.id, { status: 'published' })
    const second = await products.create(
      await createProductValidator.validate({
        name: `Other ${suffix}`,
        slug: `other-${suffix}`,
        categoryId: category.id,
        variants: [{ sku: `OTHER-${suffix}`, price: '7000' }],
      })
    )
    await products.update(second.id, { status: 'published' })
    const input = await updateVariantValidator.validate({
      params: { id: product.id, variantId: variant.id },
      salePrice: '5000',
      saleStartsAt: DateTime.utc().minus({ hours: 1 }).toISO(),
      saleEndsAt: DateTime.utc().plus({ hours: 1 }).toISO(),
    })
    const { params, ...changes } = input
    await products.updateVariant(params.id, params.variantId, changes)
    const sorted = await products.list({ category: category.slug, sort: 'price_asc' })
    assert.deepEqual(
      sorted.all().map((row) => row.id),
      [product.id, second.id]
    )
    const filtered = await products.list({
      category: category.slug,
      minPrice: '5000',
      maxPrice: '6000',
    })
    assert.deepEqual(
      filtered.all().map((row) => row.id),
      [product.id]
    )
    const empty = await products.list({ category: category.slug, inStock: true })
    assert.lengthOf(empty.all(), 0)
    const actor = await admin()
    await inventory.adjust(
      { variantId: variant.id, changeQty: 2, operationKey: `opening-${suffix}`, note: 'Opening' },
      actor.id
    )
    const available = await products.list({ category: category.slug, inStock: true })
    assert.deepEqual(
      available.all().map((row) => row.id),
      [product.id]
    )
    await assert.rejects(
      () => products.list({ minPrice: '6000', maxPrice: '5000' }),
      'Minimum price cannot exceed maximum price'
    )
    const searched = await products.list({
      q: suffix,
      category: category.slug,
      perPage: 1,
      page: 2,
    })
    assert.lengthOf(searched.all(), 1)
  }).skip(!enabled)

  test('stock adjustments are idempotent and protect reservations and variant ownership', async ({
    assert,
  }) => {
    const first = await fixture()
    const other = await fixture()
    const actor = await admin()
    const input = {
      variantId: first.variant.id,
      changeQty: 3,
      operationKey: `opening-${first.suffix}`,
      note: 'Opening stock',
    }
    const movement = await inventory.adjust(input, actor.id)
    const replay = await inventory.adjust(input, actor.id)
    assert.isString(movement.id)
    assert.equal(movement.id, replay.id)
    assert.equal(movement.variantId, first.variant.id)
    assert.lengthOf(await InventoryMovement.query().where('variant_id', first.variant.id), 1)
    await assert.rejects(
      () => inventory.adjust({ ...input, changeQty: 4 }, actor.id),
      'This operation key was used for a different adjustment'
    )
    const held = await ProductVariant.findOrFail(first.variant.id)
    held.reservedQty = 2
    await held.save()
    await assert.rejects(
      () =>
        inventory.adjust(
          { ...input, changeQty: -2, operationKey: `reduce-${first.suffix}` },
          actor.id
        ),
      'Resolve reserved stock before reducing physical stock'
    )
    await assert.rejects(
      () => products.updateVariant(first.product.id, other.variant.id, { price: '200' }),
      'Variant not found'
    )
    await assert.rejects(
      () => products.updateVariant(first.product.id, first.variant.id, { isActive: false }),
      'Resolve stock reservations before disabling this variant'
    )
    held.reservedQty = 0
    await held.save()
    await products.update(first.product.id, { status: 'published' })
    await assert.rejects(
      () => products.updateVariant(first.product.id, first.variant.id, {}, true),
      'Keep an active variant, or archive the product first'
    )
    await products.update(first.product.id, { status: 'archived' })
    await products.updateVariant(first.product.id, first.variant.id, {}, true)
  }).skip(!enabled)

  test('controllers validate inputs, serialize paginated public data and enforce staff grants', async ({
    assert,
  }) => {
    const { product, category } = await fixture()
    await products.update(product.id, { status: 'published' })
    const controller = new ProductsController()
    const response = await sessionRequest((ctx) => controller.index(ctx), {
      url: `/api/v1/products?category=${category.slug}`,
    })
    const body = response.response.getBody() as {
      data: { variants: object[] }[]
      metadata: { total: number }
    }
    assert.lengthOf(body.data, 1)
    assert.equal(body.metadata.total, 1)
    assert.notProperty(body.data[0].variants[0], 'costPrice')
    assert.notProperty(body.data[0].variants[0], 'reservedQty')
    const actor = await admin()
    actor.isSuperAdmin = false
    await actor.save()
    const loggedIn = await sessionRequest(async (ctx) => {
      await ctx.auth.use('admin').login(actor)
    })
    await sessionRequest(
      async (ctx) => {
        await assert.rejects(
          () =>
            new PermissionMiddleware().handle(ctx, async () => {}, {
              permission: 'catalog.manage',
            }),
          'This action is not permitted'
        )
        return new AccountsController().adminProfile(ctx)
      },
      { sessionId: loggedIn.session.sessionId }
    )
    await sessionRequest(async (ctx) => {
      await assert.rejects(() =>
        new AuthMiddleware().handle(ctx, async () => {}, { guard: 'admin' })
      )
    })
  }).skip(!enabled)
  test('admin controller writes use session identity, validators, params and CSRF', async ({
    assert,
  }) => {
    const actor = await admin()
    const loggedIn = await sessionRequest(async (ctx) => {
      await ctx.auth.use('admin').login(actor)
    })
    const sessionId = loggedIn.session.sessionId
    const token = loggedIn.request.csrfToken
    const controller = new ProductsController()
    const categoryController = new CategoriesController()
    const suffix = randomUUID()
    async function write(
      action: (ctx: HttpContext) => Promise<unknown>,
      body: Record<string, unknown>,
      params: Record<string, string | number> = {},
      method = 'POST',
      permission = 'catalog.manage'
    ) {
      return sessionRequest(
        (ctx) =>
          new AuthMiddleware().handle(
            ctx,
            () => new PermissionMiddleware().handle(ctx, () => action(ctx), { permission }),
            { guard: 'admin' }
          ),
        { sessionId, token, method, body, params }
      )
    }
    const categoryReply = await write((ctx) => categoryController.store(ctx), {
      name: 'New category',
      slug: `new-${suffix}`,
    })
    assert.equal(categoryReply.response.getStatus(), 201)
    const category = (categoryReply.response.getBody() as { data: { category: { id: number } } })
      .data.category
    const reply = await write((ctx) => controller.store(ctx), {
      name: 'New product',
      slug: `new-${suffix}`,
      categoryId: category.id,
      status: 'published',
      variants: [{ sku: `NEW-${suffix}`, price: '1000', stockQty: 99 }],
    })
    assert.equal(reply.response.getStatus(), 201)
    const product = (
      reply.response.getBody() as {
        data: {
          product: { id: number; status: string; variants: { id: number; stockQty: number }[] }
        }
      }
    ).data.product
    assert.equal(product.status, 'draft')
    assert.equal(product.variants[0].stockQty, 0)
    const published = await write(
      (ctx) => controller.update(ctx),
      { status: 'published' },
      { id: String(product.id) },
      'PATCH'
    )
    assert.equal(published.response.getStatus(), 200)
    const variantReply = await write(
      (ctx) => new VariantsController().store(ctx),
      {
        sku: `SECOND-${suffix}`,
        price: '2000',
        optionSignature: 'second',
      },
      { id: product.id }
    )
    assert.equal(variantReply.response.getStatus(), 201)
    const stock = await write(
      (ctx) => new InventoryController().store(ctx),
      {
        variantId: product.variants[0].id,
        changeQty: 5,
        operationKey: `opening-${suffix}`,
        note: 'Opening stock',
        adminId: 9999,
      },
      {},
      'POST',
      'inventory.adjust'
    )
    assert.equal(stock.response.getStatus(), 201)
    const movement = (stock.response.getBody() as { data: { movement: { actorAdminId: number } } })
      .data.movement
    assert.equal(movement.actorAdminId, actor.id)
    await assert.rejects(() =>
      write((ctx) => controller.update(ctx), { name: 'Invalid' }, { id: 'not-an-id' }, 'PATCH')
    )
  }).skip(!enabled)
})

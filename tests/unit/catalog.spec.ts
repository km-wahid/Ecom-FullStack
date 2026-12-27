import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import ProductVariant from '#models/product_variant'
import Product from '#models/product'
import Attribute from '#models/attribute'
import AttributeValue from '#models/attribute_value'
import VariantAttributeValue from '#models/variant_attribute_value'
import testUtils from '@adonisjs/core/services/test_utils'
import { ModelPaginator } from '@adonisjs/lucid/orm'
import ProductTransformer from '../../app/modules/catalog/product_transformer.js'
import AdminProductTransformer from '../../app/modules/catalog/admin_product_transformer.js'
import {
  createProductValidator,
  updateVariantValidator,
  productListValidator,
  updateProductValidator,
} from '#validators/catalog'
import { moneyValue, currentPrice, checkVariant } from '../../app/modules/catalog/catalog_rules.js'
import VariantTransformer from '../../app/modules/catalog/variant_transformer.js'
import AdminVariantTransformer from '../../app/modules/catalog/admin_variant_transformer.js'

test('serialized product cards retain empty and populated variant options required by the frontend', async ({
  assert,
}) => {
  const product = new Product()
  product.merge({ id: 1, name: 'Shirt', slug: 'shirt' })
  const variant = new ProductVariant()
  variant.merge({
    id: 1,
    sku: 'SHIRT',
    price: '1000',
    minPurchaseQty: 1,
    stockQty: 5,
    reservedQty: 0,
  })
  product.$setRelated('variants', [variant])
  variant.$setRelated('attributeValues', [])
  const ctx = await testUtils.createHttpContext()
  const attribute = new Attribute()
  attribute.merge({ id: 1, name: 'Size', slug: 'size' })
  const value = new AttributeValue()
  value.merge({ id: 1, attributeId: 1, value: 'Medium' })
  const assignment = new VariantAttributeValue()
  assignment.merge({ variantId: 1, attributeId: 1, attributeValueId: 1 })
  assignment.$setRelated('attribute', attribute)
  assignment.$setRelated('attributeValue', value)

  for (const assignments of [[], [assignment]]) {
    variant.$setRelated('attributeValues', assignments)
    const expected = assignments.length
      ? [{ attributeId: 1, valueId: 1, name: 'Size', slug: 'size', value: 'Medium' }]
      : []
    const paginator = new ModelPaginator(1, 20, 1, product)
    for (const Transformer of [ProductTransformer, AdminProductTransformer]) {
      const page = await ctx.serialize(Transformer.paginate(paginator.all(), paginator.getMeta()))
      const detail = await ctx.serialize({ product: Transformer.transform(product) })
      assert.deepEqual(page.data[0].variants?.[0].attributes, expected)
      assert.deepPropertyVal(detail, 'data.product.variants[0].attributes', expected)
      assert.equal(page.metadata.currentPage, 1)
    }
  }
})

test('catalog validators bound pagination and discard stock/ownership overrides', async ({
  assert,
}) => {
  const product = await createProductValidator.validate({
    name: ' Product ',
    slug: ' SOME-SLUG ',
    categoryId: 1,
    status: 'published',
    variants: [{ sku: ' test-1 ', price: '100', stockQty: 100, reservedQty: 0, productId: 42 }],
  })
  assert.equal(product.slug, 'some-slug')
  assert.notProperty(product, 'status')
  assert.equal(product.variants[0].sku, 'TEST-1')
  assert.notProperty(product.variants[0], 'stockQty')
  assert.notProperty(product.variants[0], 'productId')
  const variant = await updateVariantValidator.validate({
    params: { id: '1', variantId: '2' },
    price: '200',
    stockQty: 42,
  })
  assert.equal(variant.params.variantId, 2)
  assert.notProperty(variant, 'stockQty')
  await assert.rejects(() => productListValidator.validate({ perPage: 101 }))
  await assert.rejects(() => productListValidator.validate({ sort: 'stock_qty desc' }))
  await assert.rejects(() =>
    updateProductValidator.validate({ params: { id: -1 }, status: 'published' })
  )
})

test('prices use integer poisha and sales include start but exclude end', ({ assert }) => {
  assert.equal(moneyValue('9007199254740991'), 9007199254740991n)
  for (const value of ['-1', '1.5', '1e3', '9007199254740992', '01'])
    assert.throws(() => moneyValue(value))
  const variant = new ProductVariant()
  variant.merge({
    price: '1000',
    salePrice: '500',
    saleStartsAt: DateTime.fromISO('2026-01-01T00:00:00Z'),
    saleEndsAt: DateTime.fromISO('2026-01-02T00:00:00Z'),
    minPurchaseQty: 1,
    maxPurchaseQty: null,
  })
  checkVariant(variant)
  assert.equal(currentPrice(variant, variant.saleStartsAt!), '500')
  assert.equal(currentPrice(variant, variant.saleEndsAt!), '1000')
  variant.salePrice = '1000'
  assert.throws(() => checkVariant(variant))
  variant.salePrice = null
  assert.throws(() => checkVariant(variant))
})

test('public variant data excludes cost and reservations and nullable prices remain null', ({
  assert,
}) => {
  const variant = new ProductVariant()
  variant.$consumeAdapterResult({
    id: 1,
    price: 1000,
    sale_price: null,
    compare_at_price: null,
    cost_price: null,
    stock_qty: 5,
    reserved_qty: 4,
    min_purchase_qty: 2,
  })
  assert.isNull(variant.salePrice)
  assert.isNull(variant.compareAtPrice)
  assert.isNull(variant.costPrice)
  const data = new VariantTransformer(variant).toObject()
  assert.equal(data.currentPrice, '1000')
  assert.equal(data.availableQty, 1)
  assert.isFalse(data.inStock)
  assert.notProperty(data, 'costPrice')
  assert.notProperty(data, 'reservedQty')
  const admin = new AdminVariantTransformer(variant).toObject()
  assert.equal(admin.reservedQty, 4)
})

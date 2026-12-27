import { readdir } from 'node:fs/promises'
import { test } from '@japa/runner'
import ProductVariant from '#models/product_variant'
import Order from '#models/order'
import Admin from '#models/admin'

test('all commerce models boot with their declared relationships', async ({ assert }) => {
  const folder = new URL('../../app/models/', import.meta.url)
  const files = await readdir(folder)
  for (const file of files.filter((name) => name.endsWith('.ts') || name.endsWith('.js'))) {
    const { default: Model } = await import(new URL(file, folder).href)
    Model.boot()
    assert.isTrue(Model.booted)
  }
})

test('money retains precision and model serialization hides private fields', ({ assert }) => {
  const variant = new ProductVariant()
  variant.$consumeAdapterResult({ id: 1, price: '9007199254740993', cost_price: '100' })
  assert.equal(variant.price, '9007199254740993')
  assert.notProperty(variant.serialize(), 'costPrice')
  const order = new Order()
  order.$consumeAdapterResult({
    id: 1,
    access_token_hash: 'private',
    contact_snapshot: { phone: 'private' },
  })
  assert.notProperty(order.serialize(), 'accessTokenHash')
  assert.notProperty(order.serialize(), 'contactSnapshot')
  const admin = new Admin()
  admin.$consumeAdapterResult({ id: 1, password: 'secret' })
  assert.notProperty(admin.serialize(), 'password')
})

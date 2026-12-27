import { test } from '@japa/runner'
import redis from '@adonisjs/redis/services/main'
import env from '#start/env'
import {
  catalogListCacheKey,
  invalidatePublicCatalog,
  readPublicCatalog,
} from '#modules/catalog/public_catalog_cache'

const enabled = process.env.RUN_REDIS_TESTS === 'true'
const fallback = process.env.RUN_REDIS_FALLBACK_TEST === 'true'
if (
  (enabled || fallback) &&
  (!env.get('CATALOG_CACHE_ENABLED', false) ||
    !env.get('CATALOG_CACHE_NAMESPACE')?.startsWith('test-'))
) {
  throw new Error('Redis integration tests require an enabled cache and a test-* namespace')
}

test('public list cache admits only the two first-page sizes', ({ assert }) => {
  assert.equal(catalogListCacheKey({}), '1:20')
  assert.equal(catalogListCacheKey({ page: 1, perPage: 100 }), '1:100')
  assert.isNull(catalogListCacheKey({ page: 2, perPage: 100 }))
  assert.isNull(catalogListCacheKey({ page: 1, perPage: 7 }))
})

test('Redis reuses public JSON and invalidation isolates a concurrent fill', async ({ assert }) => {
  const connection = redis.connection('catalog').ioConnection
  if (connection.status === 'wait') await connection.connect()
  await connection.ping()
  await invalidatePublicCatalog('categories')
  await invalidatePublicCatalog('brands')

  let loads = 0
  const loadBrand = async () => ({ data: [++loads] })
  assert.deepEqual(await readPublicCatalog('brands', '1:20', loadBrand), { data: [1] })
  assert.deepEqual(await readPublicCatalog('brands', '1:20', loadBrand), { data: [1] })

  let started!: () => void
  const reading = new Promise<void>((resolve) => {
    started = resolve
  })
  let finish!: (value: string) => void
  const oldValue = new Promise<string>((resolve) => {
    finish = resolve
  })
  const oldRead = readPublicCatalog('categories', '1:20', () => {
    started()
    return oldValue
  })
  await reading
  try {
    await invalidatePublicCatalog('categories')
    assert.equal(await readPublicCatalog('categories', '1:20', async () => 'new'), 'new')
  } finally {
    finish('old')
    await oldRead
  }
  assert.equal(await readPublicCatalog('categories', '1:20', async () => 'unexpected'), 'new')
  assert.deepEqual(await readPublicCatalog('brands', '1:20', loadBrand), { data: [1] })
}).skip(!enabled)

test('an unavailable Redis falls back to the authoritative load', async ({ assert }) => {
  let loads = 0
  await invalidatePublicCatalog('hero')
  const load = async () => ++loads
  assert.equal(await readPublicCatalog('hero', 'slides', load), 1)
  assert.equal(await readPublicCatalog('hero', 'slides', load), 2)
}).skip(!fallback)

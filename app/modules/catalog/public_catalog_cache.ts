import { randomUUID } from 'node:crypto'
import cache from '@adonisjs/cache/services/main'
import redis from '@adonisjs/redis/services/main'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import type { Pagination } from '#validators/catalog'

type Resource = 'categories' | 'brands' | 'hero'
const enabled = env.get('CATALOG_CACHE_ENABLED', false)
const prefix = `chinashop:${env.get('NODE_ENV')}:${env.get('CATALOG_CACHE_NAMESPACE', 'local')}:catalog:v1`
const generationKey = (resource: Resource) => `${prefix}:${resource}:generation`
let nextWarning = 0

function warn(resource: Resource, operation: string) {
  if (operation !== 'invalidate' && Date.now() < nextWarning) return
  nextWarning = Date.now() + 30_000
  logger.warn({ resource, operation }, 'Public catalog cache unavailable')
}

export function catalogListCacheKey({ page = 1, perPage = 20 }: Pagination) {
  return page === 1 && (perPage === 20 || perPage === 100) ? `1:${perPage}` : null
}

export async function readPublicCatalog<T>(
  resource: Resource,
  suffix: string | null,
  load: () => Promise<T>
): Promise<T> {
  if (!enabled || suffix === null) return load()

  let key: string
  try {
    const connection = redis.connection('catalog')
    const versionKey = generationKey(resource)
    let generation = await connection.get(versionKey)
    if (generation === null) {
      const candidate = randomUUID()
      const created = await connection.set(versionKey, candidate, 'NX')
      generation = created ? candidate : await connection.get(versionKey)
    }
    if (generation === null) return load()
    // A fill that began before an edit can only populate the old generation.
    key = `${prefix}:${resource}:value:${generation}:${suffix}`
    const cached = await cache.get<T | undefined>({ key })
    if (cached !== undefined) return cached
  } catch {
    warn(resource, 'read')
    return load()
  }

  const value = await load()
  try {
    await cache.set({ key, value })
  } catch {
    warn(resource, 'write')
  }
  return value
}

export async function invalidatePublicCatalog(resource: Resource) {
  if (!enabled) return
  try {
    await redis.connection('catalog').set(generationKey(resource), randomUUID())
  } catch {
    warn(resource, 'invalidate')
  }
}

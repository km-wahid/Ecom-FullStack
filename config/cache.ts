import env from '#start/env'
import { defineConfig, drivers, store } from '@adonisjs/cache'
import type { InferStores } from '@adonisjs/cache/types'

const cacheConfig = defineConfig({
  default: 'catalog',
  ttl: '60s',
  stores: {
    catalog: env.get('CATALOG_CACHE_ENABLED', false)
      ? store().useL2Layer(drivers.redis({ connectionName: 'catalog' }))
      : store().useL1Layer(drivers.memory()),
  },
})

export default cacheConfig

declare module '@adonisjs/cache/types' {
  interface CacheStores extends InferStores<typeof cacheConfig> {}
}

import env from '#start/env'
import { defineConfig } from '@adonisjs/redis'
import type { InferConnections } from '@adonisjs/redis/types'

const redisConfig = defineConfig({
  connection: 'catalog',
  connections: {
    catalog: {
      host: env.get('CATALOG_REDIS_HOST', '127.0.0.1'),
      port: env.get('CATALOG_REDIS_PORT', 6379),
      username: env.get('CATALOG_REDIS_USERNAME'),
      password: env.get('CATALOG_REDIS_PASSWORD')?.release(),
      tls: env.get('CATALOG_REDIS_TLS', false) ? {} : undefined,
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0,
      commandTimeout: 200,
      connectTimeout: 500,
      retryStrategy: () => 1000,
    },
  },
})

export default redisConfig

declare module '@adonisjs/redis/types' {
  export interface RedisConnections extends InferConnections<typeof redisConfig> {}
}

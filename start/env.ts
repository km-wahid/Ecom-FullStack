/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),

  // SQLite now; optional PostgreSQL configuration for a later move.
  DB_CONNECTION: Env.schema.enum.optional(['sqlite', 'pg'] as const),
  SQLITE_DATABASE_PATH: Env.schema.string.optional(),
  DB_HOST: Env.schema.string.optional(),
  DB_PORT: Env.schema.number.optional(),
  DB_USER: Env.schema.string.optional(),
  DB_PASSWORD: Env.schema.secret.optional(),
  DB_DATABASE: Env.schema.string.optional(),
  DB_SSL: Env.schema.boolean.optional(),
  DB_POOL_MAX: Env.schema.number.optional(),

  CATALOG_CACHE_ENABLED: Env.schema.boolean.optional(),
  CATALOG_CACHE_NAMESPACE: Env.schema.string.optional(),
  CATALOG_REDIS_HOST: Env.schema.string.optional(),
  CATALOG_REDIS_PORT: Env.schema.number.optional(),
  CATALOG_REDIS_USERNAME: Env.schema.string.optional(),
  CATALOG_REDIS_PASSWORD: Env.schema.secret.optional(),
  CATALOG_REDIS_TLS: Env.schema.boolean.optional(),

  CUSTOMER_MOBILE_ENABLED: Env.schema.boolean.optional(),
  ACCOUNT_SECURITY_ENABLED: Env.schema.boolean.optional(),
  ACCOUNT_MAIL_DIRECTORY: Env.schema.string.optional(),
  ACCOUNT_MAIL_DRIVER: Env.schema.enum.optional(['local', 'disabled'] as const),
  PRODUCT_UPLOAD_DIRECTORY: Env.schema.string.optional(),
  API_DOCS_ENABLED: Env.schema.boolean.optional(),
  CORS_ORIGINS: Env.schema.string.optional(),
  LIMITER_STORE: Env.schema.enum.optional(['database', 'memory'] as const),

  // Session
  SESSION_DRIVER: Env.schema.enum(['memory', 'database'] as const),
})

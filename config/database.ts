import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { defineConfig } from '@adonisjs/lucid'

if (env.get('DB_CONNECTION') === 'pg') {
  if (
    !env.get('DB_HOST') ||
    !env.get('DB_USER') ||
    !env.get('DB_DATABASE') ||
    !env.get('DB_PASSWORD')
  ) {
    throw new Error('PostgreSQL requires DB_HOST, DB_USER, DB_DATABASE and DB_PASSWORD')
  }
  const poolMax = env.get('DB_POOL_MAX', 10)
  if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 100) {
    throw new Error('DB_POOL_MAX must be an integer between 1 and 100')
  }
  if (app.inProduction && !env.get('DB_SSL', true)) {
    throw new Error('Production PostgreSQL requires verified TLS')
  }
}
export default defineConfig({
  // SQLite is the current database; PostgreSQL configuration is for a later move.
  connection: env.get('DB_CONNECTION', 'sqlite'),
  connections: {
    sqlite: {
      client: 'better-sqlite3',
      connection: { filename: env.get('SQLITE_DATABASE_PATH', app.tmpPath('db.sqlite3')) },
      pool: {
        min: 0,
        max: 1,
        afterCreate(connection, done) {
          try {
            connection.pragma('foreign_keys = ON')
            connection.pragma('busy_timeout = 5000')
            done(null, connection)
          } catch (error) {
            done(error, connection)
          }
        },
      },
      useNullAsDefault: true,
      migrations: { naturalSort: true, paths: ['database/migrations'] },
      schemaGeneration: { enabled: true, rulesPaths: ['./database/schema_rules.js'] },
    },
    pg: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST'),
        port: env.get('DB_PORT', 5432),
        user: env.get('DB_USER'),
        password: env.get('DB_PASSWORD')?.release(),
        database: env.get('DB_DATABASE'),
        ssl: env.get('DB_SSL', true) ? { rejectUnauthorized: true } : false,
      },
      pool: { min: 0, max: env.get('DB_POOL_MAX', 10) },
      migrations: { naturalSort: true, paths: ['database/migrations'] },
      schemaGeneration: {
        enabled: true,
        rulesPaths: ['./database/schema_rules.js'],
      },
    },
  },
})

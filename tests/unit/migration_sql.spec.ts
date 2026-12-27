import { readdir } from 'node:fs/promises'
import { test } from '@japa/runner'
import knex from 'knex'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'

// Compile schema builders only: never connect, run DDL or invoke a migration runner.
for (const [client, dialect] of [
  ['better-sqlite3', 'sqlite3'],
  ['pg', 'postgres'],
] as const) {
  test(`table migrations compile for ${dialect} with their integrity constraints`, async ({
    assert,
  }) => {
    const compiler = knex({ client, useNullAsDefault: client === 'better-sqlite3' })
    const adapter = {
      debug: false,
      dialect: { name: dialect },
      get schema() {
        return compiler.schema
      },
      knexRawQuery: (sql: string) => compiler.raw(sql),
    } as unknown as QueryClientContract
    let sql = ''
    let down = ''
    const folder = new URL('../../database/migrations/', import.meta.url)
    const entries = await readdir(folder)
    for (const file of entries
      .filter((entry) => entry.endsWith('.ts') || entry.endsWith('.js'))
      .sort()) {
      const { default: Migration } = await import(new URL(file, folder).href)
      const migration = new Migration(adapter, file)
      await migration.up()
      const statements = (migration as unknown as { trackedCalls: { toQuery(): string }[] })
        .trackedCalls
      const migrationSql = statements.map((builder) => builder.toQuery()).join('\n')
      assert.isAtMost(
        (migrationSql.match(/create table /gi) ?? []).length,
        1,
        `${file} must define at most one table`
      )
      sql += migrationSql + '\n'
      // SQLite column removal requires live table metadata; do not trigger that rebuild.
      if (dialect === 'sqlite3' && file.includes('extend_users')) continue
      const reverse = new Migration(adapter, file)
      await reverse.down()
      down += (reverse as unknown as { trackedCalls: { toQuery(): string }[] }).trackedCalls
        .map((builder) => builder.toQuery())
        .join('\n')
    }
    assert.include(sql, 'reserved_qty <= stock_qty')
    assert.include(sql, 'payments_one_active')
    assert.include(sql, 'image_variant_product_fk')
    assert.include(sql, 'actor_admin_id IS NOT NULL')
    assert.include(sql, 'CREATE UNIQUE INDEX analytics_purchase_once')
    assert.include(down, 'drop table')
    if (dialect === 'sqlite3') {
      assert.notInclude(sql, 'ALTER TABLE product_images ADD CONSTRAINT')
      assert.notInclude(sql.toLowerCase(), 'using gin')
      assert.include(sql, 'users_integrity_insert')
      assert.include(sql, '9007199254740991')
    } else {
      assert.include(sql.toLowerCase(), 'using gin')
    }
    await compiler.destroy()
  })
}

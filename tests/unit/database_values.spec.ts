import { test } from '@japa/runner'
import knex from 'knex'
import {
  databaseDate,
  readDate,
  encodeJson,
  decodeJson,
} from '../../app/helpers/database_values.js'
import Setting from '#models/setting'

test('JSON snapshots bind to SQLite text and decode consistently with PostgreSQL objects', async ({
  assert,
}) => {
  const database = knex({
    client: 'better-sqlite3',
    connection: { filename: ':memory:' },
    useNullAsDefault: true,
  })
  try {
    const value = { name: 'Customer', options: ['Red'], nested: { amount: '10000' } }
    // SELECT only: no schema, tables, migrations or fixtures are created.
    const [row] = await database.raw("SELECT json_extract(?, '$.name') AS name", [
      encodeJson(value),
    ])
    assert.equal(row.name, 'Customer')
    assert.deepEqual(decodeJson(encodeJson(value)), value)
    assert.deepEqual(decodeJson(value), value)
    const setting = new Setting()
    setting.$consumeAdapterResult({ id: 1, value: encodeJson(value) })
    assert.deepEqual(setting.value, value)
  } finally {
    await database.destroy()
  }
})

test('raw timestamp bindings are stable UTC across SQLite and PostgreSQL', ({ assert }) => {
  const date = new Date('2026-10-21T05:15:30.123Z')
  assert.equal(readDate(databaseDate(date)).toISOString(), date.toISOString())
  assert.equal(readDate('2026-10-21 05:15:30').toISOString(), '2026-10-21T05:15:30.000Z')
  assert.isNull(databaseDate(null))
  const setting = new Setting()
  setting.$consumeAdapterResult({ id: 1, created_at: databaseDate(date) })
  assert.equal(setting.createdAt.toUTC().toISO(), date.toISOString())
})

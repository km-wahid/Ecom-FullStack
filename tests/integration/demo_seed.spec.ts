import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import Admin from '#models/admin'
import DemoSeeder from '../../database/seeders/demo/demo_seeder.js'

const enabled = process.env.RUN_DB_TESTS === 'true'
if (
  enabled &&
  (env.get('NODE_ENV') !== 'test' ||
    env.get('DB_CONNECTION') !== 'sqlite' ||
    !env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3'))
)
  throw new Error('Demo seed test requires an isolated SQLite test database')

test.group('Demo seed', (group) => {
  group.each.setup(() => {
    if (enabled) return testUtils.db().withGlobalTransaction()
  })

  test('repeat seeding preserves existing passwords, privileges and adjusted stock', async ({
    assert,
  }) => {
    const admin = await Admin.create({
      fullName: 'Existing demo account',
      email: 'admin.demo@chinashop.test',
      password: 'existing-account-password',
      isSuperAdmin: false,
      status: 'suspended',
    })
    const passwordHash = admin.password
    const seeder = new DemoSeeder(db.connection())
    await seeder.run()
    await db.from('product_variants').where('sku', 'DEMO-1-DEFAULT').update({ stock_qty: 17 })
    await seeder.run()
    await admin.refresh()
    assert.equal(admin.password, passwordHash)
    assert.isFalse(admin.isSuperAdmin)
    assert.equal(admin.status, 'suspended')
    const count = await db
      .from('products')
      .whereLike('slug', 'demo-%')
      .count('* as total')
      .firstOrFail()
    assert.equal(Number(count.total), 6)
    const variant = await db.from('product_variants').where('sku', 'DEMO-1-DEFAULT').firstOrFail()
    assert.equal(variant.stock_qty, 17)
    const movements = await db.from('inventory_movements').where('variant_id', variant.id)
    assert.lengthOf(movements, 1)
    assert.equal(movements[0].change_qty, 25)
    assert.equal(movements[0].actor_type, 'system')
    assert.equal(
      await db
        .from('admin_roles')
        .where('admin_id', admin.id)
        .count('* as total')
        .then((rows) => Number(rows[0].total)),
      0
    )
  }).skip(!enabled)
})

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  private restoreSqliteUserChecks() {
    if (this.db.dialect.name !== 'sqlite3') return
    // SQLite rebuilds users to change column nullability and drops its triggers.
    for (const operation of ['INSERT', 'UPDATE']) {
      const name = `users_integrity_${operation.toLowerCase()}`
      this.schema.raw(`DROP TRIGGER IF EXISTS ${name}`)
      this.schema.raw(
        `CREATE TRIGGER ${name} BEFORE ${operation} ON users WHEN NEW.status NOT IN ('active','suspended') OR NEW.email <> lower(trim(NEW.email)) BEGIN SELECT RAISE(ABORT, 'Invalid user status or normalized email'); END`
      )
    }
  }

  async up() {
    this.schema.alterTable('users', (table) => {
      table.setNullable('email')
      table.timestamp('phone_verified_at', { useTz: true }).nullable()
    })
    this.restoreSqliteUserChecks()
    this.schema.raw(
      'CREATE UNIQUE INDEX users_verified_phone_unique ON users (phone) WHERE phone_verified_at IS NOT NULL'
    )
    this.schema.alterTable('addresses', (table) => {
      table.string('landmark', 250).nullable()
    })
    this.schema.createTable('customer_phone_challenges', (table) => {
      table.uuid('id').primary()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
        .index()
      table.string('purpose', 16).notNullable()
      table.string('phone', 20).notNullable()
      table.string('proof', 64).notNullable()
      table.integer('account_version').nullable()
      table.timestamp('expires_at', { useTz: true }).notNullable().index()
      table.check("purpose IN ('signup', 'change', 'reset')")
    })
  }

  async down() {
    // Restore the old constraint first. Accounts without email must be resolved before rollback.
    this.schema.alterTable('users', (table) => table.dropNullable('email'))
    this.schema.dropTable('customer_phone_challenges')
    this.schema.raw('DROP INDEX users_verified_phone_unique')
    this.schema.alterTable('users', (table) => table.dropColumn('phone_verified_at'))
    this.schema.alterTable('addresses', (table) => table.dropColumn('landmark'))
    this.restoreSqliteUserChecks()
  }
}

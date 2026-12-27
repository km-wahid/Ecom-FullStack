import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.string('phone', 20).nullable().index()
      table.string('status', 16).notNullable().defaultTo('active')
      table.timestamp('email_verified_at', { useTz: true }).nullable()
      table.timestamp('last_login_at', { useTz: true }).nullable()
      table.timestamp('deleted_at', { useTz: true }).nullable()
    })
    if (this.db.dialect.name === 'postgres') {
      this.schema.raw(
        "ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active','suspended'))"
      )
      this.schema.raw(
        'ALTER TABLE users ADD CONSTRAINT users_normalized_email_check CHECK (email = lower(trim(email)))'
      )
    } else {
      for (const operation of ['INSERT', 'UPDATE']) {
        this.schema.raw(
          `CREATE TRIGGER users_integrity_${operation.toLowerCase()} BEFORE ${operation} ON users WHEN NEW.status NOT IN ('active','suspended') OR NEW.email <> lower(trim(NEW.email)) BEGIN SELECT RAISE(ABORT, 'Invalid user status or normalized email'); END`
        )
      }
    }
  }

  async down() {
    if (this.db.dialect.name !== 'postgres') {
      this.schema.raw('DROP TRIGGER IF EXISTS users_integrity_insert')
      this.schema.raw('DROP TRIGGER IF EXISTS users_integrity_update')
    }
    this.schema.alterTable('users', (table) => {
      if (this.db.dialect.name === 'postgres')
        table.dropChecks(['users_status_check', 'users_normalized_email_check'])
      table.dropColumns('phone', 'status', 'email_verified_at', 'last_login_at', 'deleted_at')
    })
  }
}

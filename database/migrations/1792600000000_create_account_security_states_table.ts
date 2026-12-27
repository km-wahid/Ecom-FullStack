import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('account_security_states', (table) => {
      table.increments('id')
      table.string('actor_type', 16).notNullable()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
        .unique()
      table
        .integer('admin_id')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('CASCADE')
        .unique()
      table.integer('version').notNullable().defaultTo(0)
      table.text('mfa_secret').nullable()
      table.text('mfa_pending_secret').nullable()
      table.timestamp('mfa_pending_expires_at', { useTz: true }).nullable()
      table.integer('mfa_counter').nullable()
      table.jsonb('recovery_code_hashes').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check(
        "(actor_type = 'customer' AND user_id IS NOT NULL AND admin_id IS NULL AND mfa_secret IS NULL AND mfa_pending_secret IS NULL AND mfa_counter IS NULL) OR (actor_type = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL)"
      )
      table.check('version BETWEEN 0 AND 2147483647')
      table.check('mfa_counter IS NULL OR mfa_counter >= 0')
      table.check(
        '(mfa_pending_secret IS NULL AND mfa_pending_expires_at IS NULL) OR (mfa_pending_secret IS NOT NULL AND mfa_pending_expires_at IS NOT NULL)'
      )
      table.check('mfa_secret IS NOT NULL OR mfa_counter IS NULL')
    })
  }
  async down() {
    this.schema.dropTable('account_security_states')
  }
}

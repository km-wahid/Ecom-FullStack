import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('account_action_tokens', (table) => {
      table.increments('id')
      table.string('actor_type', 16).notNullable()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
        .index()
      table
        .integer('admin_id')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('CASCADE')
        .index()
      table.string('kind', 32).notNullable()
      table.string('email', 254).notNullable()
      table.string('token_hash', 64).notNullable().unique()
      table.integer('version').notNullable()
      table.timestamp('expires_at', { useTz: true }).notNullable()
      table.timestamp('used_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check(
        "(actor_type = 'customer' AND user_id IS NOT NULL AND admin_id IS NULL) OR (actor_type = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL)"
      )
      table.check("kind IN ('password_reset','email_verification')")
      table.check("kind <> 'email_verification' OR actor_type = 'customer'")
      table.check('version BETWEEN 0 AND 2147483647')
      table.index(['kind', 'expires_at'])
    })
  }
  async down() {
    this.schema.dropTable('account_action_tokens')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('carts', (table) => {
      table.increments('id')
      table.uuid('public_id').notNullable()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.string('guest_token_hash', 64).nullable()
      table.string('status', 16).notNullable().defaultTo('active')
      table.timestamp('expires_at', { useTz: true }).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('(user_id IS NULL) <> (guest_token_hash IS NULL)')
      table.check("status IN ('active','converted','merged','expired')")
      table.unique(['public_id'])
      table.unique(['guest_token_hash'])
      table.index(['status', 'expires_at'])
      table.index(['public_id'])
    })
    this.schema.raw(
      "CREATE UNIQUE INDEX carts_one_active_customer ON carts (user_id) WHERE status = 'active' AND user_id IS NOT NULL"
    )
  }

  async down() {
    this.schema.dropTable('carts')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('checkout_idempotency', (table) => {
      table.increments('id')
      table.string('owner_hash', 64).notNullable()
      table.string('key', 120).notNullable()
      table.string('request_hash', 64).notNullable()
      table
        .integer('order_id')
        .nullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('expires_at', { useTz: true }).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['owner_hash', 'key'])
      table.index(['expires_at'])
    })
  }

  async down() {
    this.schema.dropTable('checkout_idempotency')
  }
}

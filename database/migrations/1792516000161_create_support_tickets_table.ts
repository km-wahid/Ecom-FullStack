import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('support_tickets', (table) => {
      table.increments('id')
      table.uuid('public_id').notNullable()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_id')
        .nullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table.jsonb('contact_snapshot').notNullable()
      table.string('subject', 200).notNullable()
      table.string('status', 16).notNullable().defaultTo('open')
      table
        .integer('assigned_to')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('closed_at', { useTz: true }).nullable()
      table.timestamp('anonymized_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("status IN ('open','in_progress','closed')")
      table.unique(['public_id'])
      table.index(['public_id'])
    })
  }

  async down() {
    this.schema.dropTable('support_tickets')
  }
}

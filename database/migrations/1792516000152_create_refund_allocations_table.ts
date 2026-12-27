import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('refund_allocations', (table) => {
      table.increments('id')
      table
        .integer('refund_id')
        .notNullable()
        .references('id')
        .inTable('refunds')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_item_id')
        .nullable()
        .references('id')
        .inTable('order_items')
        .onDelete('RESTRICT')
        .index()
      table.string('kind', 16).notNullable()
      table.bigInteger('amount').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('amount > 0')
      table.check("kind IN ('item','shipping','adjustment')")
      table.check("(kind = 'item') = (order_item_id IS NOT NULL)")
      table
        .foreign(['refund_id', 'order_id'], 'allocation_refund_order_fk')
        .references(['id', 'order_id'])
        .inTable('refunds')
        .onDelete('RESTRICT')
      table
        .foreign(['order_item_id', 'order_id'], 'allocation_item_order_fk')
        .references(['id', 'order_id'])
        .inTable('order_items')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(amount IS NULL OR (typeof(amount) = 'integer' AND amount <= 9007199254740991))"
        )
    })
  }

  async down() {
    this.schema.dropTable('refund_allocations')
  }
}

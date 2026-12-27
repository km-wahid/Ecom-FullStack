import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('analytics_events', (table) => {
      table.bigIncrements('id')
      table.uuid('event_id').notNullable()
      table.string('event_type', 60).notNullable()
      table.string('session_hash', 64).nullable()
      table
        .integer('product_id')
        .nullable()
        .references('id')
        .inTable('products')
        .onDelete('RESTRICT')
        .index()
      table.string('placement', 100).nullable()
      table
        .integer('order_id')
        .nullable()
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
      table.jsonb('metadata').nullable()
      table.timestamp('occurred_at', { useTz: true }).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['event_id'])
      table.index(['event_type', 'occurred_at'])
      table.index(['placement', 'product_id', 'occurred_at'])
      table.index(['event_id'])
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
    })
    this.schema.raw(
      "CREATE UNIQUE INDEX analytics_purchase_once ON analytics_events (order_id) WHERE event_type = 'purchase' AND order_id IS NOT NULL"
    )
  }

  async down() {
    this.schema.dropTable('analytics_events')
  }
}

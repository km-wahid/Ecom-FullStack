import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('shipment_items', (table) => {
      table.increments('id')
      table
        .integer('shipment_id')
        .notNullable()
        .references('id')
        .inTable('shipments')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_item_id')
        .notNullable()
        .references('id')
        .inTable('order_items')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table.integer('quantity').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('quantity > 0')
      table.unique(['shipment_id', 'order_item_id'])
      table
        .foreign(['shipment_id', 'order_id'], 'shipment_order_fk')
        .references(['id', 'order_id'])
        .inTable('shipments')
        .onDelete('RESTRICT')
      table
        .foreign(['order_item_id', 'order_id'], 'shipment_item_order_fk')
        .references(['id', 'order_id'])
        .inTable('order_items')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "quantity IS NULL OR (typeof(quantity) = 'integer' AND quantity BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('shipment_items')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('return_items', (table) => {
      table.increments('id')
      table
        .integer('return_id')
        .notNullable()
        .references('id')
        .inTable('returns')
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
      table.integer('sellable_quantity').notNullable().defaultTo(0)
      table.text('condition_note').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('quantity > 0 AND sellable_quantity >= 0 AND sellable_quantity <= quantity')
      table.unique(['return_id', 'order_item_id'])
      table
        .foreign(['return_id', 'order_id'], 'return_order_fk')
        .references(['id', 'order_id'])
        .inTable('returns')
        .onDelete('RESTRICT')
      table
        .foreign(['order_item_id', 'order_id'], 'return_item_order_fk')
        .references(['id', 'order_id'])
        .inTable('order_items')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "quantity IS NULL OR (typeof(quantity) = 'integer' AND quantity BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sellable_quantity IS NULL OR (typeof(sellable_quantity) = 'integer' AND sellable_quantity BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('return_items')
  }
}

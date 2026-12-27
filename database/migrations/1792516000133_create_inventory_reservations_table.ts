import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('inventory_reservations', (table) => {
      table.increments('id')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('variant_id')
        .notNullable()
        .references('id')
        .inTable('product_variants')
        .onDelete('RESTRICT')
        .index()
      table.integer('quantity').notNullable()
      table.string('status', 16).notNullable().defaultTo('active')
      table.timestamp('expires_at', { useTz: true }).notNullable()
      table.timestamp('released_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('quantity > 0')
      table.check("status IN ('active','consumed','released','expired')")
      table.check(
        "(status = 'active' AND released_at IS NULL) OR (status <> 'active' AND released_at IS NOT NULL)"
      )
      table.unique(['order_id', 'variant_id'])
      table.index(['variant_id', 'status', 'expires_at'])
      table.index(['status', 'expires_at'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "quantity IS NULL OR (typeof(quantity) = 'integer' AND quantity BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('inventory_reservations')
  }
}

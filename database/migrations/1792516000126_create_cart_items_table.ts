import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('cart_items', (table) => {
      table.increments('id')
      table
        .integer('cart_id')
        .notNullable()
        .references('id')
        .inTable('carts')
        .onDelete('CASCADE')
        .index()
      table
        .integer('variant_id')
        .notNullable()
        .references('id')
        .inTable('product_variants')
        .onDelete('RESTRICT')
        .index()
      table.integer('quantity').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('quantity > 0')
      table.unique(['cart_id', 'variant_id'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "quantity IS NULL OR (typeof(quantity) = 'integer' AND quantity BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('cart_items')
  }
}

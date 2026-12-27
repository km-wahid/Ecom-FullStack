import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('wishlist_items', (table) => {
      table.increments('id')
      table
        .integer('wishlist_id')
        .notNullable()
        .references('id')
        .inTable('wishlists')
        .onDelete('CASCADE')
        .index()
      table
        .integer('product_id')
        .notNullable()
        .references('id')
        .inTable('products')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['wishlist_id', 'product_id'])
    })
  }

  async down() {
    this.schema.dropTable('wishlist_items')
  }
}

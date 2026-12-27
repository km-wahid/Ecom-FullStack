import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('homepage_section_products', (table) => {
      table.increments('id')
      table
        .integer('section_id')
        .notNullable()
        .references('id')
        .inTable('homepage_sections')
        .onDelete('CASCADE')
        .index()
      table
        .integer('product_id')
        .notNullable()
        .references('id')
        .inTable('products')
        .onDelete('RESTRICT')
        .index()
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['section_id', 'product_id'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sort_order IS NULL OR (typeof(sort_order) = 'integer' AND sort_order BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('homepage_section_products')
  }
}

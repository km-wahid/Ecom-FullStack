import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('product_images', (table) => {
      table.increments('id')
      table
        .integer('product_id')
        .notNullable()
        .references('id')
        .inTable('products')
        .onDelete('CASCADE')
        .index()
      table.integer('variant_id').nullable()
      table.string('object_key', 512).notNullable()
      table.string('alt_text', 250).notNullable()
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.index(['variant_id'])
      table
        .foreign(['variant_id', 'product_id'], 'image_variant_product_fk')
        .references(['id', 'product_id'])
        .inTable('product_variants')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "variant_id IS NULL OR (typeof(variant_id) = 'integer' AND variant_id BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sort_order IS NULL OR (typeof(sort_order) = 'integer' AND sort_order BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('product_images')
  }
}

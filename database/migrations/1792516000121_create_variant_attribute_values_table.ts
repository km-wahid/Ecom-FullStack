import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('variant_attribute_values', (table) => {
      table.increments('id')
      table
        .integer('variant_id')
        .notNullable()
        .references('id')
        .inTable('product_variants')
        .onDelete('CASCADE')
        .index()
      table
        .integer('attribute_id')
        .notNullable()
        .references('id')
        .inTable('attributes')
        .onDelete('RESTRICT')
        .index()
      table.integer('attribute_value_id').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['variant_id', 'attribute_id'])
      table.index(['attribute_value_id'])
      table
        .foreign(['attribute_value_id', 'attribute_id'], 'variant_value_attribute_fk')
        .references(['id', 'attribute_id'])
        .inTable('attribute_values')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "attribute_value_id IS NULL OR (typeof(attribute_value_id) = 'integer' AND attribute_value_id BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('variant_attribute_values')
  }
}

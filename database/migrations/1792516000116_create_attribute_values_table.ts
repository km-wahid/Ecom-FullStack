import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('attribute_values', (table) => {
      table.increments('id')
      table
        .integer('attribute_id')
        .notNullable()
        .references('id')
        .inTable('attributes')
        .onDelete('RESTRICT')
        .index()
      table.string('value', 120).notNullable()
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['attribute_id', 'value'])
      table.unique(['id', 'attribute_id'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sort_order IS NULL OR (typeof(sort_order) = 'integer' AND sort_order BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('attribute_values')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('category_attributes', (table) => {
      table.increments('id')
      table
        .integer('category_id')
        .notNullable()
        .references('id')
        .inTable('categories')
        .onDelete('CASCADE')
        .index()
      table
        .integer('attribute_id')
        .notNullable()
        .references('id')
        .inTable('attributes')
        .onDelete('RESTRICT')
        .index()
      table.boolean('is_filterable').notNullable().defaultTo(true)
      table.boolean('is_variant_option').notNullable().defaultTo(false)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['category_id', 'attribute_id'])
    })
  }

  async down() {
    this.schema.dropTable('category_attributes')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('homepage_sections', (table) => {
      table.increments('id')
      table.string('key', 80).notNullable()
      table.string('title', 180).notNullable()
      table.text('subtitle').nullable()
      table.string('kind', 32).notNullable()
      table.jsonb('selection_rule').nullable()
      table
        .integer('collection_id')
        .nullable()
        .references('id')
        .inTable('collections')
        .onDelete('RESTRICT')
        .index()
      table.boolean('is_active').notNullable().defaultTo(false)
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('starts_at', { useTz: true }).nullable()
      table.timestamp('ends_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at')
      table.check(
        "kind IN ('hero','categories','products','collection','trust','reviews','content')"
      )
      table.unique(['key'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sort_order IS NULL OR (typeof(sort_order) = 'integer' AND sort_order BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('homepage_sections')
  }
}

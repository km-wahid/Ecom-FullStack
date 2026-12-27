import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('categories', (table) => {
      table.increments('id')
      table
        .integer('parent_id')
        .nullable()
        .references('id')
        .inTable('categories')
        .onDelete('RESTRICT')
        .index()
      table.string('name', 150).notNullable()
      table.string('slug', 180).notNullable()
      table.text('description').nullable()
      table.string('image_key', 512).nullable()
      table.boolean('is_visible').notNullable().defaultTo(true)
      table.integer('sort_order').notNullable().defaultTo(0)
      table.string('seo_title', 180).nullable()
      table.string('seo_description', 320).nullable()
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('parent_id IS NULL OR parent_id <> id')
      table.check('slug = lower(trim(slug))')
      table.unique(['slug'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sort_order IS NULL OR (typeof(sort_order) = 'integer' AND sort_order BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('categories')
  }
}

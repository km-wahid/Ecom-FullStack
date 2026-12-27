import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('products', (table) => {
      table.increments('id')
      table.string('name', 200).notNullable()
      table.string('slug', 220).notNullable()
      table.text('summary').nullable()
      table.text('description').nullable()
      table
        .integer('brand_id')
        .nullable()
        .references('id')
        .inTable('brands')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('category_id')
        .notNullable()
        .references('id')
        .inTable('categories')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('tax_class_id')
        .nullable()
        .references('id')
        .inTable('tax_classes')
        .onDelete('RESTRICT')
        .index()
      table.string('status', 20).notNullable().defaultTo('draft')
      table.timestamp('published_at', { useTz: true }).nullable()
      table.string('seo_title', 180).nullable()
      table.string('seo_description', 320).nullable()
      table.text('keywords').notNullable().defaultTo('')
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("status IN ('draft','published','unpublished','archived')")
      table.check("status <> 'published' OR published_at IS NOT NULL")
      table.check('slug = lower(trim(slug))')
      table.unique(['slug'])
      table.index(['status', 'published_at'])
      table.index(['category_id', 'status'])
    })
    if (this.db.dialect.name === 'postgres') {
      this.schema.raw(
        "CREATE INDEX products_search ON products USING GIN (to_tsvector('simple', name || ' ' || coalesce(summary, '') || ' ' || keywords))"
      )
    }
  }

  async down() {
    this.schema.dropTable('products')
  }
}

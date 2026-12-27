import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('content_pages', (table) => {
      table.increments('id')
      table.string('title', 180).notNullable()
      table.string('slug', 180).notNullable()
      table.jsonb('body').notNullable()
      table.string('status', 16).notNullable().defaultTo('draft')
      table.timestamp('published_at', { useTz: true }).nullable()
      table.string('seo_title', 180).nullable()
      table.string('seo_description', 320).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("status IN ('draft','published','archived')")
      table.check("status <> 'published' OR published_at IS NOT NULL")
      table.check('slug = lower(trim(slug))')
      table.unique(['slug'])
    })
  }

  async down() {
    this.schema.dropTable('content_pages')
  }
}

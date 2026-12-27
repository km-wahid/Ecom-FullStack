import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('brands', (table) => {
      table.increments('id')
      table.string('name', 120).notNullable()
      table.string('slug', 150).notNullable()
      table.string('logo_key', 512).nullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('slug = lower(trim(slug))')
      table.unique(['slug'])
    })
  }

  async down() {
    this.schema.dropTable('brands')
  }
}

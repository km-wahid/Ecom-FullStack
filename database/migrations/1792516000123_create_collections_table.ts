import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('collections', (table) => {
      table.increments('id')
      table.string('name', 150).notNullable()
      table.string('slug', 180).notNullable()
      table.text('description').nullable()
      table.boolean('is_active').notNullable().defaultTo(false)
      table.timestamp('starts_at', { useTz: true }).nullable()
      table.timestamp('ends_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at')
      table.check('slug = lower(trim(slug))')
      table.unique(['slug'])
    })
  }

  async down() {
    this.schema.dropTable('collections')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('attributes', (table) => {
      table.increments('id')
      table.string('name', 120).notNullable()
      table.string('slug', 120).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('slug = lower(trim(slug))')
      table.unique(['slug'])
    })
  }

  async down() {
    this.schema.dropTable('attributes')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('tax_classes', (table) => {
      table.increments('id')
      table.string('name', 120).notNullable()
      table.string('code', 40).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['code'])
    })
  }

  async down() {
    this.schema.dropTable('tax_classes')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('settings', (table) => {
      table.increments('id')
      table.string('key', 120).notNullable()
      table.jsonb('value').notNullable()
      table
        .integer('updated_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['key'])
    })
  }

  async down() {
    this.schema.dropTable('settings')
  }
}

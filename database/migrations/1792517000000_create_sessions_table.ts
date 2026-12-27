import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sessions'
  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.string('id').primary()
      table.text('data').notNullable()
      // Framework metadata; a session may contain both customer and admin guards.
      table.string('user_id').nullable().index()
      table.timestamp('expires_at').notNullable().index()
    })
  }
  async down() {
    this.schema.dropTable(this.tableName)
  }
}

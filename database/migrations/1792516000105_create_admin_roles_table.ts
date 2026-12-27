import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('admin_roles', (table) => {
      table.increments('id')
      table
        .integer('admin_id')
        .notNullable()
        .references('id')
        .inTable('admins')
        .onDelete('CASCADE')
        .index()
      table
        .integer('role_id')
        .notNullable()
        .references('id')
        .inTable('roles')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('assigned_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['admin_id', 'role_id'])
    })
  }

  async down() {
    this.schema.dropTable('admin_roles')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('admins', (table) => {
      table.increments('id')
      table.string('full_name', 120).notNullable()
      table.string('email', 254).notNullable()
      table.string('password', 255).notNullable()
      table.boolean('is_super_admin').notNullable().defaultTo(false)
      table.string('status', 16).notNullable().defaultTo('active')
      table.timestamp('last_login_at', { useTz: true }).nullable()
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('email = lower(trim(email))')
      table.check("status IN ('active','suspended')")
      table.unique(['email'])
    })
  }

  async down() {
    this.schema.dropTable('admins')
  }
}

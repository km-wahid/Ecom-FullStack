import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('audit_logs', (table) => {
      table.bigIncrements('id')
      table.string('action', 100).notNullable()
      table.string('target_type', 100).notNullable()
      table.string('target_id', 100).notNullable()
      table.jsonb('old_values').nullable()
      table.jsonb('new_values').nullable()
      table.string('request_id', 100).nullable()
      table.string('ip', 45).nullable()
      table.string('actor_type', 16).notNullable()
      table
        .integer('actor_admin_id')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('actor_user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.string('system_action', 100).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check(
        "(actor_type = 'admin' AND actor_admin_id IS NOT NULL AND actor_user_id IS NULL AND system_action IS NULL) OR (actor_type = 'customer' AND actor_user_id IS NOT NULL AND actor_admin_id IS NULL AND system_action IS NULL) OR (actor_type = 'system' AND actor_user_id IS NULL AND actor_admin_id IS NULL AND system_action IS NOT NULL)"
      )
      table.index(['target_type', 'target_id'])
      table.index(['created_at'])
      table.index(['target_id'])
      table.index(['request_id'])
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
    })
  }

  async down() {
    this.schema.dropTable('audit_logs')
  }
}

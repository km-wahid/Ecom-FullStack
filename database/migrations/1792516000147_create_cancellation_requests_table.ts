import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('cancellation_requests', (table) => {
      table.increments('id')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table.text('reason').notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table
        .integer('decided_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('decided_at', { useTz: true }).nullable()
      table.text('decision_note').nullable()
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
      table.check("status IN ('pending','approved','rejected')")
      table.check(
        "(status = 'pending' AND decided_by IS NULL AND decided_at IS NULL) OR (status <> 'pending' AND decided_by IS NOT NULL AND decided_at IS NOT NULL)"
      )
    })
  }

  async down() {
    this.schema.dropTable('cancellation_requests')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('payment_events', (table) => {
      table.bigIncrements('id')
      table
        .integer('payment_id')
        .notNullable()
        .references('id')
        .inTable('payments')
        .onDelete('RESTRICT')
        .index()
      table.string('operation_key', 160).notNullable()
      table.string('from_status', 32).nullable()
      table.string('to_status', 32).notNullable()
      table.bigInteger('amount').notNullable().defaultTo(0)
      table.text('note').nullable()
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
      table.check('amount >= 0')
      table.unique(['operation_key'])
      table.index(['payment_id', 'created_at'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(amount IS NULL OR (typeof(amount) = 'integer' AND amount <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
    })
  }

  async down() {
    this.schema.dropTable('payment_events')
  }
}

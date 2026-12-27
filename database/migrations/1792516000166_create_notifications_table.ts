import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('notifications', (table) => {
      table.bigIncrements('id')
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_id')
        .nullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .bigInteger('outbox_event_id')
        .nullable()
        .references('id')
        .inTable('outbox_events')
        .onDelete('RESTRICT')
        .index()
      table.string('channel', 16).notNullable()
      table.string('type', 100).notNullable()
      table.jsonb('recipient_snapshot').notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table.integer('attempts').notNullable().defaultTo(0)
      table.timestamp('sent_at', { useTz: true }).nullable()
      table.string('provider_reference', 160).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("channel IN ('email','sms','in_app')")
      table.check("status IN ('pending','sent','failed')")
      table.check('attempts >= 0')
      table.index(['status', 'created_at'])
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "attempts IS NULL OR (typeof(attempts) = 'integer' AND attempts BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('notifications')
  }
}

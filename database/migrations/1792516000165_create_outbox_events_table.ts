import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('outbox_events', (table) => {
      table.bigIncrements('id')
      table.uuid('event_id').notNullable()
      table.string('type', 100).notNullable()
      table.jsonb('payload').notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table.integer('attempts').notNullable().defaultTo(0)
      table.timestamp('available_at', { useTz: true }).notNullable()
      table.timestamp('locked_until', { useTz: true }).nullable()
      table.timestamp('processed_at', { useTz: true }).nullable()
      table.string('last_error_code', 100).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("status IN ('pending','processing','completed','failed')")
      table.check('attempts >= 0')
      table.unique(['event_id'])
      table.index(['status', 'available_at'])
      table.index(['event_id'])
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "attempts IS NULL OR (typeof(attempts) = 'integer' AND attempts BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('outbox_events')
  }
}

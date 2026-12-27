import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('search_events', (table) => {
      table.bigIncrements('id')
      table.uuid('event_id').notNullable()
      table.string('session_hash', 64).nullable()
      table.string('normalized_term', 200).notNullable()
      table.integer('result_count').notNullable()
      table.timestamp('occurred_at', { useTz: true }).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('result_count >= 0')
      table.unique(['event_id'])
      table.index(['normalized_term', 'occurred_at'])
      table.index(['event_id'])
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "result_count IS NULL OR (typeof(result_count) = 'integer' AND result_count BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('search_events')
  }
}

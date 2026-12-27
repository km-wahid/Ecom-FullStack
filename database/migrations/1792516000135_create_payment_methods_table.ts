import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('payment_methods', (table) => {
      table.increments('id')
      table.string('code', 40).notNullable()
      table.string('name', 120).notNullable()
      table.string('kind', 16).notNullable()
      table.jsonb('instructions').notNullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("kind IN ('cod','manual')")
      table.unique(['code'])
    })
  }

  async down() {
    this.schema.dropTable('payment_methods')
  }
}

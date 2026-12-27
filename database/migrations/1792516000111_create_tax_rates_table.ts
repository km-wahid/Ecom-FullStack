import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('tax_rates', (table) => {
      table.increments('id')
      table
        .integer('tax_class_id')
        .notNullable()
        .references('id')
        .inTable('tax_classes')
        .onDelete('RESTRICT')
        .index()
      table.string('name', 120).notNullable()
      table.integer('rate_bps').notNullable()
      table.boolean('inclusive').notNullable().defaultTo(false)
      table.timestamp('starts_at', { useTz: true }).notNullable()
      table.timestamp('ends_at', { useTz: true }).nullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('rate_bps BETWEEN 0 AND 10000')
      table.check('ends_at IS NULL OR ends_at > starts_at')
      table.index(['tax_class_id', 'starts_at'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "rate_bps IS NULL OR (typeof(rate_bps) = 'integer' AND rate_bps BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('tax_rates')
  }
}

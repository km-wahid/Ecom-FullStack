import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('refunds', (table) => {
      table.increments('id')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('payment_id')
        .notNullable()
        .references('id')
        .inTable('payments')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('return_id')
        .nullable()
        .references('id')
        .inTable('returns')
        .onDelete('RESTRICT')
        .index()
      table.bigInteger('amount').notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table.string('operation_key', 160).notNullable()
      table.text('reason').notNullable()
      table
        .integer('processed_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('processed_at', { useTz: true }).nullable()
      table.string('provider_reference', 160).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('amount > 0')
      table.check("status IN ('pending','processing','completed','failed')")
      table.unique(['operation_key'])
      table.unique(['id', 'order_id'])
      table.unique(['payment_id', 'provider_reference'])
      table
        .foreign(['payment_id', 'order_id'], 'refund_payment_order_fk')
        .references(['id', 'order_id'])
        .inTable('payments')
        .onDelete('RESTRICT')
      table
        .foreign(['return_id', 'order_id'], 'refund_return_order_fk')
        .references(['id', 'order_id'])
        .inTable('returns')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(amount IS NULL OR (typeof(amount) = 'integer' AND amount <= 9007199254740991))"
        )
    })
  }

  async down() {
    this.schema.dropTable('refunds')
  }
}

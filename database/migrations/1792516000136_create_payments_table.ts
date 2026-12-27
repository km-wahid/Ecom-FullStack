import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('payments', (table) => {
      table.increments('id')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('method_id')
        .notNullable()
        .references('id')
        .inTable('payment_methods')
        .onDelete('RESTRICT')
        .index()
      table.jsonb('method_snapshot').notNullable()
      table.bigInteger('amount').notNullable()
      table.string('currency', 3).notNullable().defaultTo('BDT')
      table.string('status', 32).notNullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.bigInteger('received_amount').notNullable().defaultTo(0)
      table.bigInteger('refunded_amount').notNullable().defaultTo(0)
      table.string('transaction_ref', 160).nullable()
      table.timestamp('received_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('amount >= 0 AND received_amount >= 0 AND received_amount <= amount')
      table.check('refunded_amount >= 0 AND refunded_amount <= received_amount')
      table.check("currency = 'BDT'")
      table.check(
        "status IN ('unpaid','pending','submitted','verified','collected','rejected','failed','refund_pending','partially_refunded','refunded','superseded')"
      )
      table.unique(['id', 'order_id'])
      table.unique(['id', 'method_id'])
      table.index(['status', 'created_at'])
      table.check('received_amount = 0 OR received_at IS NOT NULL')
      table.check(
        "status NOT IN ('verified','collected','refund_pending','partially_refunded','refunded') OR received_at IS NOT NULL"
      )
      table.check("status <> 'refunded' OR refunded_amount = received_amount")
      table.check(
        "status <> 'partially_refunded' OR (refunded_amount > 0 AND refunded_amount < received_amount)"
      )
      table.check("status <> 'superseded' OR (NOT is_active AND received_amount = 0)")
      table.check('transaction_ref IS NULL OR transaction_ref = upper(trim(transaction_ref))')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(amount IS NULL OR (typeof(amount) = 'integer' AND amount <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(received_amount IS NULL OR (typeof(received_amount) = 'integer' AND received_amount <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(refunded_amount IS NULL OR (typeof(refunded_amount) = 'integer' AND refunded_amount <= 9007199254740991))"
        )
    })
    this.schema.raw(
      'CREATE UNIQUE INDEX payments_one_active ON payments (order_id) WHERE is_active'
    )
    this.schema.raw(
      'CREATE UNIQUE INDEX payments_provider_ref ON payments (method_id, transaction_ref) WHERE transaction_ref IS NOT NULL'
    )
  }

  async down() {
    this.schema.dropTable('payments')
  }
}

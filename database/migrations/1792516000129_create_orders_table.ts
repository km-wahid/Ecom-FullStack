import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('orders', (table) => {
      table.increments('id')
      table.uuid('public_id').notNullable()
      table.string('order_no', 40).notNullable()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.string('access_token_hash', 64).notNullable()
      table.jsonb('contact_snapshot').notNullable()
      table.jsonb('shipping_snapshot').notNullable()
      table.jsonb('delivery_snapshot').notNullable()
      table.jsonb('payment_instructions_snapshot').notNullable()
      table.string('currency', 3).notNullable().defaultTo('BDT')
      table.bigInteger('subtotal').notNullable()
      table.bigInteger('discount').notNullable().defaultTo(0)
      table.bigInteger('delivery_fee').notNullable()
      table.bigInteger('tax').notNullable().defaultTo(0)
      table.bigInteger('total').notNullable()
      table.string('status', 32).notNullable().defaultTo('pending_confirmation')
      table.string('payment_status', 32).notNullable().defaultTo('unpaid')
      table.boolean('payment_resolution_required').notNullable().defaultTo(false)
      table.timestamp('reservation_expires_at', { useTz: true }).notNullable()
      table.timestamp('initial_submission_at', { useTz: true }).nullable()
      table.jsonb('reservation_policy_snapshot').notNullable()
      table.timestamp('placed_at', { useTz: true }).notNullable()
      table.timestamp('confirmed_at', { useTz: true }).nullable()
      table.timestamp('cancelled_at', { useTz: true }).nullable()
      table.timestamp('anonymized_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("currency = 'BDT'")
      table.check(
        'subtotal >= 0 AND discount >= 0 AND discount <= subtotal AND delivery_fee >= 0 AND tax >= 0'
      )
      table.check('total = subtotal - discount + delivery_fee + tax')
      table.check(
        "status IN ('pending_confirmation','confirmed','processing','shipped','delivered','cancelled','delivery_failed')"
      )
      table.check(
        "payment_status IN ('unpaid','pending','submitted','verified','collected','rejected','failed','refund_pending','partially_refunded','refunded')"
      )
      table.unique(['public_id'])
      table.unique(['order_no'])
      table.unique(['access_token_hash'])
      table.index(['status', 'reservation_expires_at'])
      table.index(['user_id', 'placed_at'])
      table.index(['placed_at'])
      table.index(['public_id'])
      table.check('reservation_expires_at > placed_at')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(subtotal IS NULL OR (typeof(subtotal) = 'integer' AND subtotal <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(discount IS NULL OR (typeof(discount) = 'integer' AND discount <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(delivery_fee IS NULL OR (typeof(delivery_fee) = 'integer' AND delivery_fee <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check("(tax IS NULL OR (typeof(tax) = 'integer' AND tax <= 9007199254740991))")
      if (this.db.dialect.name !== 'postgres')
        table.check("(total IS NULL OR (typeof(total) = 'integer' AND total <= 9007199254740991))")
    })
    this.schema.raw("CREATE INDEX orders_contact_phone ON orders ((contact_snapshot->>'phone'))")
  }

  async down() {
    this.schema.dropTable('orders')
  }
}

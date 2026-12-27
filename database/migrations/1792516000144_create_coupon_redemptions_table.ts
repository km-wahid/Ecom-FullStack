import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('coupon_redemptions', (table) => {
      table.increments('id')
      table
        .integer('coupon_id')
        .notNullable()
        .references('id')
        .inTable('coupons')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.string('guest_identity_hash', 64).nullable()
      table.bigInteger('discount_amount').notNullable()
      table.string('status', 16).notNullable().defaultTo('claimed')
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('discount_amount >= 0')
      table.check('(user_id IS NULL) <> (guest_identity_hash IS NULL)')
      table.check("status IN ('claimed','redeemed','released')")
      table.unique(['order_id'])
      table.index(['coupon_id', 'status'])
      table.index(['coupon_id', 'user_id'])
      table.index(['coupon_id', 'guest_identity_hash'])
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(discount_amount IS NULL OR (typeof(discount_amount) = 'integer' AND discount_amount <= 9007199254740991))"
        )
    })
  }

  async down() {
    this.schema.dropTable('coupon_redemptions')
  }
}

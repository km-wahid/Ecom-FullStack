import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('coupon_customers', (table) => {
      table.increments('id')
      table
        .integer('coupon_id')
        .notNullable()
        .references('id')
        .inTable('coupons')
        .onDelete('CASCADE')
        .index()
      table
        .integer('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['coupon_id', 'user_id'])
    })
  }

  async down() {
    this.schema.dropTable('coupon_customers')
  }
}

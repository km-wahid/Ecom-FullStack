import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('coupon_categories', (table) => {
      table.increments('id')
      table
        .integer('coupon_id')
        .notNullable()
        .references('id')
        .inTable('coupons')
        .onDelete('CASCADE')
        .index()
      table
        .integer('category_id')
        .notNullable()
        .references('id')
        .inTable('categories')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['coupon_id', 'category_id'])
    })
  }

  async down() {
    this.schema.dropTable('coupon_categories')
  }
}

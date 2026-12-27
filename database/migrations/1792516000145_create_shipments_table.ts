import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('shipments', (table) => {
      table.increments('id')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table.string('courier', 120).notNullable()
      table.string('tracking_no', 160).nullable()
      table.string('status', 24).notNullable().defaultTo('pending')
      table.timestamp('shipped_at', { useTz: true }).nullable()
      table.timestamp('delivered_at', { useTz: true }).nullable()
      table.timestamp('returned_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("status IN ('pending','shipped','delivered','delivery_failed','returned')")
      table.unique(['id', 'order_id'])
      table.unique(['courier', 'tracking_no'])
    })
  }

  async down() {
    this.schema.dropTable('shipments')
  }
}

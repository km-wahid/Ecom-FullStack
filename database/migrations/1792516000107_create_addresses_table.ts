import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('addresses', (table) => {
      table.increments('id')
      table
        .integer('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
        .index()
      table.string('label', 60).notNullable()
      table.string('recipient_name', 120).notNullable()
      table.string('phone', 20).notNullable()
      table
        .integer('area_id')
        .notNullable()
        .references('id')
        .inTable('delivery_areas')
        .onDelete('RESTRICT')
        .index()
      table.text('address_line').notNullable()
      table.string('postal_code', 20).nullable()
      table.boolean('is_default').notNullable().defaultTo(false)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
    })
    this.schema.raw(
      'CREATE UNIQUE INDEX addresses_one_default ON addresses (user_id) WHERE is_default'
    )
  }

  async down() {
    this.schema.dropTable('addresses')
  }
}

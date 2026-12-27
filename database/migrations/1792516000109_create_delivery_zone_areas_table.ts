import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('delivery_zone_areas', (table) => {
      table.increments('id')
      table
        .integer('zone_id')
        .notNullable()
        .references('id')
        .inTable('delivery_zones')
        .onDelete('CASCADE')
        .index()
      table
        .integer('area_id')
        .notNullable()
        .references('id')
        .inTable('delivery_areas')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.unique(['area_id'])
    })
  }

  async down() {
    this.schema.dropTable('delivery_zone_areas')
  }
}

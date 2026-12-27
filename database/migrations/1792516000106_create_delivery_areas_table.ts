import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('delivery_areas', (table) => {
      table.increments('id')
      table
        .integer('parent_id')
        .nullable()
        .references('id')
        .inTable('delivery_areas')
        .onDelete('RESTRICT')
        .index()
      table.string('name', 120).notNullable()
      table.string('code', 40).notNullable()
      table.string('kind', 16).notNullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("kind IN ('division','district','upazila','area')")
      table.check('parent_id IS NULL OR parent_id <> id')
      table.unique(['code'])
    })
  }

  async down() {
    this.schema.dropTable('delivery_areas')
  }
}

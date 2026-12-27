import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('banners', (table) => {
      table.increments('id')
      table.string('title', 180).notNullable()
      table.string('image_key', 512).notNullable()
      table.string('mobile_image_key', 512).nullable()
      table.string('link_url', 2048).notNullable()
      table.string('position', 80).notNullable()
      table.timestamp('starts_at', { useTz: true }).nullable()
      table.timestamp('ends_at', { useTz: true }).nullable()
      table.boolean('is_active').notNullable().defaultTo(false)
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "sort_order IS NULL OR (typeof(sort_order) = 'integer' AND sort_order BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('banners')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('reviews', (table) => {
      table.increments('id')
      table
        .integer('product_id')
        .notNullable()
        .references('id')
        .inTable('products')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_item_id')
        .notNullable()
        .references('id')
        .inTable('order_items')
        .onDelete('RESTRICT')
        .index()
      table.integer('rating').notNullable()
      table.text('body').notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table
        .integer('moderated_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('moderated_at', { useTz: true }).nullable()
      table.text('moderation_note').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('rating BETWEEN 1 AND 5')
      table.check("status IN ('pending','approved','rejected')")
      table.unique(['order_item_id'])
      table.index(['product_id', 'status', 'created_at'])
      table.check(
        "(status = 'pending' AND moderated_by IS NULL AND moderated_at IS NULL) OR (status <> 'pending' AND moderated_by IS NOT NULL AND moderated_at IS NOT NULL)"
      )
      table
        .foreign(['order_item_id', 'product_id'], 'review_item_product_fk')
        .references(['id', 'product_id'])
        .inTable('order_items')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "rating IS NULL OR (typeof(rating) = 'integer' AND rating BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('reviews')
  }
}

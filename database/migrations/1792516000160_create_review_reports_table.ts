import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('review_reports', (table) => {
      table.increments('id')
      table
        .integer('review_id')
        .notNullable()
        .references('id')
        .inTable('reviews')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.text('reason').notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table
        .integer('reviewed_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('reviewed_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("status IN ('pending','resolved','dismissed')")
      table.unique(['review_id', 'user_id'])
      table.check(
        "(status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL) OR (status <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)"
      )
    })
  }

  async down() {
    this.schema.dropTable('review_reports')
  }
}

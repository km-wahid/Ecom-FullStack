import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('consent_records', (table) => {
      table.increments('id')
      table
        .integer('user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('subscription_id')
        .nullable()
        .references('id')
        .inTable('newsletter_subscriptions')
        .onDelete('RESTRICT')
        .index()
      table.string('purpose', 80).notNullable()
      table.string('policy_version', 40).notNullable()
      table.boolean('granted').notNullable()
      table.timestamp('recorded_at', { useTz: true }).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('user_id IS NOT NULL OR subscription_id IS NOT NULL')
    })
  }

  async down() {
    this.schema.dropTable('consent_records')
  }
}

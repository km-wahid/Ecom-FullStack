import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('newsletter_subscriptions', (table) => {
      table.increments('id')
      table.string('email', 254).notNullable()
      table.string('status', 16).notNullable().defaultTo('pending')
      table.timestamp('consented_at', { useTz: true }).nullable()
      table.timestamp('unsubscribed_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('email = lower(trim(email))')
      table.check("status IN ('pending','subscribed','unsubscribed')")
      table.unique(['email'])
    })
  }

  async down() {
    this.schema.dropTable('newsletter_subscriptions')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('payment_submissions', (table) => {
      table.increments('id')
      table
        .integer('payment_id')
        .notNullable()
        .references('id')
        .inTable('payments')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('method_id')
        .notNullable()
        .references('id')
        .inTable('payment_methods')
        .onDelete('RESTRICT')
        .index()
      table.string('sender_number', 20).nullable()
      table.string('transaction_ref', 160).notNullable()
      table.string('proof_key', 512).nullable()
      table.timestamp('submitted_at', { useTz: true }).notNullable()
      table.string('review_status', 16).notNullable().defaultTo('pending')
      table
        .integer('reviewed_by')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table.timestamp('reviewed_at', { useTz: true }).nullable()
      table.text('review_note').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check("review_status IN ('pending','approved','rejected')")
      table.check(
        "(review_status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL) OR (review_status <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)"
      )
      table.check('transaction_ref = upper(trim(transaction_ref))')
      table.unique(['method_id', 'transaction_ref'])
      table.index(['review_status', 'submitted_at'])
      table
        .foreign(['payment_id', 'method_id'], 'submission_method_fk')
        .references(['id', 'method_id'])
        .inTable('payments')
        .onDelete('RESTRICT')
    })
  }

  async down() {
    this.schema.dropTable('payment_submissions')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('inventory_movements', (table) => {
      table.bigIncrements('id')
      table
        .integer('variant_id')
        .notNullable()
        .references('id')
        .inTable('product_variants')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('order_id')
        .nullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table.integer('change_qty').notNullable()
      table.string('reason', 32).notNullable()
      table.string('operation_key', 160).notNullable()
      table.text('note').nullable()
      table.string('actor_type', 16).notNullable()
      table
        .integer('actor_admin_id')
        .nullable()
        .references('id')
        .inTable('admins')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('actor_user_id')
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
        .index()
      table.string('system_action', 100).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check(
        "(actor_type = 'admin' AND actor_admin_id IS NOT NULL AND actor_user_id IS NULL AND system_action IS NULL) OR (actor_type = 'customer' AND actor_user_id IS NOT NULL AND actor_admin_id IS NULL AND system_action IS NULL) OR (actor_type = 'system' AND actor_user_id IS NULL AND actor_admin_id IS NULL AND system_action IS NOT NULL)"
      )
      table.check('change_qty <> 0')
      table.check("reason IN ('sale','restock','adjustment','return','cancellation','damage')")
      table.unique(['operation_key'])
      table.index(['variant_id', 'created_at'])
      table.check(
        "(reason NOT IN ('sale','damage') OR change_qty < 0) AND (reason NOT IN ('restock','return','cancellation') OR change_qty > 0)"
      )
      if (this.db.dialect.name !== 'postgres') table.check('id <= 9007199254740991')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "change_qty IS NULL OR (typeof(change_qty) = 'integer' AND change_qty BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('inventory_movements')
  }
}

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('order_items', (table) => {
      table.increments('id')
      table
        .integer('order_id')
        .notNullable()
        .references('id')
        .inTable('orders')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('variant_id')
        .notNullable()
        .references('id')
        .inTable('product_variants')
        .onDelete('RESTRICT')
        .index()
      table
        .integer('product_id')
        .notNullable()
        .references('id')
        .inTable('products')
        .onDelete('RESTRICT')
        .index()
      table.string('product_name', 200).notNullable()
      table.string('sku', 100).notNullable()
      table.jsonb('options_snapshot').notNullable()
      table.bigInteger('unit_price').notNullable()
      table.integer('quantity').notNullable()
      table.bigInteger('discount').notNullable().defaultTo(0)
      table.bigInteger('tax').notNullable().defaultTo(0)
      table.jsonb('tax_snapshot').notNullable()
      table.bigInteger('line_total').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('unit_price >= 0 AND quantity > 0')
      table.check('discount >= 0 AND discount <= unit_price * quantity AND tax >= 0')
      table.check('line_total = unit_price * quantity - discount + tax')
      table.check('sku = upper(trim(sku))')
      table.unique(['order_id', 'variant_id'])
      table.unique(['id', 'order_id'])
      table.unique(['id', 'product_id'])
      table
        .foreign(['variant_id', 'product_id'], 'order_item_variant_product_fk')
        .references(['id', 'product_id'])
        .inTable('product_variants')
        .onDelete('RESTRICT')
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(unit_price IS NULL OR (typeof(unit_price) = 'integer' AND unit_price <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(discount IS NULL OR (typeof(discount) = 'integer' AND discount <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check("(tax IS NULL OR (typeof(tax) = 'integer' AND tax <= 9007199254740991))")
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(line_total IS NULL OR (typeof(line_total) = 'integer' AND line_total <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "quantity IS NULL OR (typeof(quantity) = 'integer' AND quantity BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('order_items')
  }
}

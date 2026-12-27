import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('product_variants', (table) => {
      table.increments('id')
      table
        .integer('product_id')
        .notNullable()
        .references('id')
        .inTable('products')
        .onDelete('RESTRICT')
        .index()
      table.string('sku', 100).notNullable()
      table.string('option_signature', 512).notNullable().defaultTo('default')
      table.bigInteger('price').notNullable()
      table.bigInteger('sale_price').nullable()
      table.timestamp('sale_starts_at', { useTz: true }).nullable()
      table.timestamp('sale_ends_at', { useTz: true }).nullable()
      table.bigInteger('compare_at_price').nullable()
      table.bigInteger('cost_price').nullable()
      table.integer('min_purchase_qty').notNullable().defaultTo(1)
      table.integer('max_purchase_qty').nullable()
      table.integer('low_stock_threshold').notNullable().defaultTo(5)
      table.integer('stock_qty').notNullable().defaultTo(0)
      table.integer('reserved_qty').notNullable().defaultTo(0)
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('price >= 0')
      table.check(
        'sale_price IS NULL OR (sale_price >= 0 AND sale_price < price AND sale_starts_at IS NOT NULL AND sale_ends_at IS NOT NULL AND sale_ends_at > sale_starts_at)'
      )
      table.check('(sale_price IS NOT NULL) OR (sale_starts_at IS NULL AND sale_ends_at IS NULL)')
      table.check('compare_at_price IS NULL OR compare_at_price >= price')
      table.check('cost_price IS NULL OR cost_price >= 0')
      table.check(
        'min_purchase_qty > 0 AND (max_purchase_qty IS NULL OR max_purchase_qty >= min_purchase_qty)'
      )
      table.check('low_stock_threshold >= 0')
      table.check('stock_qty >= 0 AND reserved_qty >= 0 AND reserved_qty <= stock_qty')
      table.check('sku = upper(trim(sku))')
      table.unique(['sku'])
      table.unique(['product_id', 'option_signature'])
      table.unique(['id', 'product_id'])
      if (this.db.dialect.name !== 'postgres')
        table.check("(price IS NULL OR (typeof(price) = 'integer' AND price <= 9007199254740991))")
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(sale_price IS NULL OR (typeof(sale_price) = 'integer' AND sale_price <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(compare_at_price IS NULL OR (typeof(compare_at_price) = 'integer' AND compare_at_price <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(cost_price IS NULL OR (typeof(cost_price) = 'integer' AND cost_price <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "min_purchase_qty IS NULL OR (typeof(min_purchase_qty) = 'integer' AND min_purchase_qty BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "max_purchase_qty IS NULL OR (typeof(max_purchase_qty) = 'integer' AND max_purchase_qty BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "low_stock_threshold IS NULL OR (typeof(low_stock_threshold) = 'integer' AND low_stock_threshold BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "stock_qty IS NULL OR (typeof(stock_qty) = 'integer' AND stock_qty BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "reserved_qty IS NULL OR (typeof(reserved_qty) = 'integer' AND reserved_qty BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('product_variants')
  }
}

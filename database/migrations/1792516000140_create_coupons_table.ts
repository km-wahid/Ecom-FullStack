import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('coupons', (table) => {
      table.increments('id')
      table.string('code', 80).notNullable()
      table.string('type', 16).notNullable()
      table.bigInteger('value').notNullable()
      table.bigInteger('min_order').notNullable().defaultTo(0)
      table.bigInteger('max_discount').nullable()
      table.timestamp('starts_at', { useTz: true }).notNullable()
      table.timestamp('ends_at', { useTz: true }).notNullable()
      table.integer('usage_limit').nullable()
      table.integer('per_customer_limit').nullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('code = upper(trim(code))')
      table.check("type IN ('percent','fixed')")
      table.check("value > 0 AND (type <> 'percent' OR value <= 10000)")
      table.check('min_order >= 0 AND (max_discount IS NULL OR max_discount >= 0)')
      table.check('ends_at > starts_at')
      table.check('usage_limit IS NULL OR usage_limit > 0')
      table.check('per_customer_limit IS NULL OR per_customer_limit > 0')
      table.unique(['code'])
      if (this.db.dialect.name !== 'postgres')
        table.check("(value IS NULL OR (typeof(value) = 'integer' AND value <= 9007199254740991))")
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(min_order IS NULL OR (typeof(min_order) = 'integer' AND min_order <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(max_discount IS NULL OR (typeof(max_discount) = 'integer' AND max_discount <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "usage_limit IS NULL OR (typeof(usage_limit) = 'integer' AND usage_limit BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "per_customer_limit IS NULL OR (typeof(per_customer_limit) = 'integer' AND per_customer_limit BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('coupons')
  }
}

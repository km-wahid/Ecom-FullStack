import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('delivery_zones', (table) => {
      table.increments('id')
      table.string('name', 120).notNullable()
      table.bigInteger('fee').notNullable()
      table.bigInteger('free_delivery_threshold').nullable()
      table.integer('min_days').notNullable()
      table.integer('max_days').notNullable()
      table.boolean('cod_available').notNullable().defaultTo(true)
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.check('fee >= 0')
      table.check('free_delivery_threshold IS NULL OR free_delivery_threshold >= 0')
      table.check('min_days >= 0 AND max_days >= min_days')
      if (this.db.dialect.name !== 'postgres')
        table.check("(fee IS NULL OR (typeof(fee) = 'integer' AND fee <= 9007199254740991))")
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "(free_delivery_threshold IS NULL OR (typeof(free_delivery_threshold) = 'integer' AND free_delivery_threshold <= 9007199254740991))"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "min_days IS NULL OR (typeof(min_days) = 'integer' AND min_days BETWEEN -2147483648 AND 2147483647)"
        )
      if (this.db.dialect.name !== 'postgres')
        table.check(
          "max_days IS NULL OR (typeof(max_days) = 'integer' AND max_days BETWEEN -2147483648 AND 2147483647)"
        )
    })
  }

  async down() {
    this.schema.dropTable('delivery_zones')
  }
}

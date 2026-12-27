import Product from '#models/product'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import { BaseModel, column, manyToMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class Collection extends BaseModel {
  static table = 'collections'

  static publicQuery() {
    const now = DateTime.utc().toSQL()!
    return this.query()
      .where('is_active', true)
      .where((query) => query.whereNull('starts_at').orWhere('starts_at', '<=', now))
      .where((query) => query.whereNull('ends_at').orWhere('ends_at', '>', now))
  }

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare slug: string

  @column()
  declare description: string | null

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime()
  declare startsAt: DateTime | null

  @column.dateTime()
  declare endsAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @manyToMany(() => Product, {
    pivotTable: 'collection_products',
    pivotForeignKey: 'collection_id',
    pivotRelatedForeignKey: 'product_id',
    pivotColumns: ['sort_order'],
  })
  declare products: ManyToMany<typeof Product>
}

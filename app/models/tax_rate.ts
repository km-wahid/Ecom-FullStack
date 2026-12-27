import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import TaxClass from '#models/tax_class'

export default class TaxRate extends BaseModel {
  static table = 'tax_rates'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare taxClassId: number

  @column()
  declare name: string

  @column()
  declare rateBps: number

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare inclusive: boolean

  @column.dateTime()
  declare startsAt: DateTime

  @column.dateTime()
  declare endsAt: DateTime | null

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => TaxClass, { foreignKey: 'taxClassId' })
  declare taxClass: BelongsTo<typeof TaxClass>
}

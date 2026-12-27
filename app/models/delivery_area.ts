import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class DeliveryArea extends BaseModel {
  static table = 'delivery_areas'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare parentId: number | null

  @column()
  declare name: string

  @column()
  declare code: string

  @column()
  declare kind: string

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => DeliveryArea, { foreignKey: 'parentId' })
  declare parent: BelongsTo<typeof DeliveryArea>
}

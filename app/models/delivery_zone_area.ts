import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import DeliveryArea from '#models/delivery_area'
import DeliveryZone from '#models/delivery_zone'

export default class DeliveryZoneArea extends BaseModel {
  static table = 'delivery_zone_areas'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare zoneId: number

  @column()
  declare areaId: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => DeliveryZone, { foreignKey: 'zoneId' })
  declare zone: BelongsTo<typeof DeliveryZone>

  @belongsTo(() => DeliveryArea, { foreignKey: 'areaId' })
  declare area: BelongsTo<typeof DeliveryArea>
}

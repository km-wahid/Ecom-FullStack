import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class DeliveryZone extends BaseModel {
  static table = 'delivery_zones'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare fee: string

  @column({
    consume: (value: string | number | bigint | null) => (value === null ? null : String(value)),
  })
  declare freeDeliveryThreshold: string | null

  @column()
  declare minDays: number

  @column()
  declare maxDays: number

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare codAvailable: boolean

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

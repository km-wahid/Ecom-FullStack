import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class PaymentMethod extends BaseModel {
  static table = 'payment_methods'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare code: string

  @column()
  declare name: string

  @column()
  declare kind: string

  @column({ prepare: encodeJson, consume: decodeJson })
  declare instructions: Record<string, unknown> | unknown[]

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

import { encodeJson, decodeJson } from '../helpers/database_values.js'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Order from '#models/order'
import OutboxEvent from '#models/outbox_event'
import User from '#models/user'

export default class Notification extends BaseModel {
  static table = 'notifications'

  @column({ isPrimary: true, consume: (value: string | number | bigint) => String(value) })
  declare id: string

  @column()
  declare userId: number | null

  @column()
  declare orderId: number | null

  @column({ consume: (value: string | number | bigint) => String(value) })
  declare outboxEventId: string | null

  @column()
  declare channel: string

  @column()
  declare type: string

  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare recipientSnapshot: Record<string, unknown> | unknown[]

  @column()
  declare status: string

  @column()
  declare attempts: number

  @column.dateTime()
  declare sentAt: DateTime | null

  @column()
  declare providerReference: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Order, { foreignKey: 'orderId' })
  declare order: BelongsTo<typeof Order>

  @belongsTo(() => OutboxEvent, { foreignKey: 'outboxEventId' })
  declare outboxEvent: BelongsTo<typeof OutboxEvent>
}

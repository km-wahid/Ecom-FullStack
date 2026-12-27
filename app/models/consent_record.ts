import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import NewsletterSubscription from '#models/newsletter_subscription'
import User from '#models/user'

export default class ConsentRecord extends BaseModel {
  static table = 'consent_records'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare subscriptionId: number | null

  @column()
  declare purpose: string

  @column()
  declare policyVersion: string

  @column({ consume: (value: boolean | number) => Boolean(value) })
  declare granted: boolean

  @column.dateTime()
  declare recordedAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @belongsTo(() => NewsletterSubscription, { foreignKey: 'subscriptionId' })
  declare subscription: BelongsTo<typeof NewsletterSubscription>
}

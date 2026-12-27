import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class NewsletterSubscription extends BaseModel {
  static table = 'newsletter_subscriptions'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare email: string

  @column()
  declare status: string

  @column.dateTime()
  declare consentedAt: DateTime | null

  @column.dateTime()
  declare unsubscribedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}

import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
export default class AccountActionToken extends BaseModel {
  static table = 'account_action_tokens'
  @column({ isPrimary: true }) declare id: number
  @column() declare actorType: 'customer' | 'admin'
  @column() declare userId: number | null
  @column() declare adminId: number | null
  @column() declare kind: 'password_reset' | 'email_verification'
  @column({ serializeAs: null }) declare email: string
  @column({ serializeAs: null }) declare tokenHash: string
  @column({ serializeAs: null }) declare version: number
  @column.dateTime() declare expiresAt: DateTime
  @column.dateTime() declare usedAt: DateTime | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}

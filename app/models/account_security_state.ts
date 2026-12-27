import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import { encodeJson, decodeJson } from '../helpers/database_values.js'
export default class AccountSecurityState extends BaseModel {
  static table = 'account_security_states'
  @column({ isPrimary: true }) declare id: number
  @column() declare actorType: 'customer' | 'admin'
  @column() declare userId: number | null
  @column() declare adminId: number | null
  @column() declare version: number
  @column({ serializeAs: null }) declare mfaSecret: string | null
  @column({ serializeAs: null }) declare mfaPendingSecret: string | null
  @column.dateTime({ serializeAs: null }) declare mfaPendingExpiresAt: DateTime | null
  @column({ serializeAs: null }) declare mfaCounter: number | null
  @column({ serializeAs: null, prepare: encodeJson, consume: decodeJson })
  declare recoveryCodeHashes: string[]
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}

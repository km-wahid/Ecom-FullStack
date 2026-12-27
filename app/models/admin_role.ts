import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Role from '#models/role'

export default class AdminRole extends BaseModel {
  static table = 'admin_roles'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare adminId: number

  @column()
  declare roleId: number

  @column()
  declare assignedBy: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Admin, { foreignKey: 'adminId' })
  declare admin: BelongsTo<typeof Admin>

  @belongsTo(() => Role, { foreignKey: 'roleId' })
  declare role: BelongsTo<typeof Role>

  @belongsTo(() => Admin, { foreignKey: 'assignedBy' })
  declare assignedByActor: BelongsTo<typeof Admin>
}

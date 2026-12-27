import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Admin from '#models/admin'
import Review from '#models/review'
import User from '#models/user'

export default class ReviewReport extends BaseModel {
  static table = 'review_reports'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare reviewId: number

  @column()
  declare userId: number

  @column()
  declare reason: string

  @column()
  declare status: string

  @column()
  declare reviewedBy: number | null

  @column.dateTime()
  declare reviewedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Review, { foreignKey: 'reviewId' })
  declare review: BelongsTo<typeof Review>

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Admin, { foreignKey: 'reviewedBy' })
  declare reviewedByActor: BelongsTo<typeof Admin>
}

import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import HomepageSection from '#models/homepage_section'
import Product from '#models/product'

export default class HomepageSectionProduct extends BaseModel {
  static table = 'homepage_section_products'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare sectionId: number

  @column()
  declare productId: number

  @column()
  declare sortOrder: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => HomepageSection, { foreignKey: 'sectionId' })
  declare section: BelongsTo<typeof HomepageSection>

  @belongsTo(() => Product, { foreignKey: 'productId' })
  declare product: BelongsTo<typeof Product>
}

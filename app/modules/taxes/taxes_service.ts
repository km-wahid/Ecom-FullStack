import { type DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import TaxClass from '#models/tax_class'
import TaxRate from '#models/tax_rate'
import Product from '#models/product'
import AppException from '#exceptions/app_exception'
import type { NewTaxClass, NewTaxRate } from '#validators/taxes'
import { databaseDate } from '../../helpers/database_values.js'
export default class TaxesService {
  classes(page = 1, perPage = 20) {
    return TaxClass.query().orderBy('id').paginate(page, perPage)
  }
  async saveClass(input: Partial<NewTaxClass>, id?: number) {
    const taxClass = id ? await TaxClass.find(id) : new TaxClass()
    if (!taxClass) throw new AppException('TAX_CLASS_NOT_FOUND', 'Tax class not found', 404)
    await taxClass.merge(input).save()
    return taxClass
  }
  async removeClass(id: number) {
    await db.transaction(async (trx) => {
      const taxClass = await TaxClass.query({ client: trx }).where('id', id).forUpdate().first()
      if (!taxClass) throw new AppException('TAX_CLASS_NOT_FOUND', 'Tax class not found', 404)
      if (await Product.query({ client: trx }).where('tax_class_id', id).first())
        throw new AppException(
          'TAX_CLASS_IN_USE',
          'Remove product references before deleting this tax class'
        )
      await TaxRate.query({ client: trx }).where('tax_class_id', id).delete()
      await taxClass.delete()
    })
  }
  async rates(classId: number, page = 1, perPage = 20) {
    if (!(await TaxClass.find(classId)))
      throw new AppException('TAX_CLASS_NOT_FOUND', 'Tax class not found', 404)
    return TaxRate.query()
      .where('tax_class_id', classId)
      .orderBy('starts_at', 'desc')
      .orderBy('id', 'desc')
      .paginate(page, perPage)
  }
  async saveRate(classId: number, input: Partial<NewTaxRate>, id?: number) {
    return db.transaction(async (trx) => {
      const taxClass = await TaxClass.query({ client: trx })
        .where('id', classId)
        .forUpdate()
        .first()
      if (!taxClass) throw new AppException('TAX_CLASS_NOT_FOUND', 'Tax class not found', 404)
      const rate = id
        ? await TaxRate.query({ client: trx })
            .where('tax_class_id', classId)
            .where('id', id)
            .first()
        : new TaxRate()
      if (!rate) throw new AppException('TAX_RATE_NOT_FOUND', 'Tax rate not found', 404)
      rate.useTransaction(trx)
      const { startsAt, endsAt, ...fields } = input
      rate.merge({
        ...fields,
        taxClassId: classId,
        ...(startsAt !== undefined ? { startsAt: startsAt.toUTC().startOf('second') } : {}),
        ...(endsAt !== undefined ? { endsAt: endsAt?.toUTC().startOf('second') ?? null } : {}),
      })
      if (rate.endsAt && rate.endsAt <= rate.startsAt)
        throw new AppException('INVALID_TAX_WINDOW', 'Tax rate end must follow its start', 422)
      if (rate.isActive !== false) {
        const overlapping = TaxRate.query({ client: trx })
          .where('tax_class_id', classId)
          .where('is_active', true)
          .where((q) =>
            q.whereNull('ends_at').orWhere('ends_at', '>', databaseDate(rate.startsAt.toJSDate()))
          )
        if (id) overlapping.whereNot('id', id)
        if (rate.endsAt) overlapping.where('starts_at', '<', databaseDate(rate.endsAt.toJSDate()))
        if (await overlapping.first())
          throw new AppException('TAX_RATE_OVERLAP', 'Active tax rate schedules cannot overlap')
      }
      await rate.save()
      await rate.refresh()
      return rate
    })
  }
  async effective(classIds: number[], now: DateTime, trx: TransactionClientContract) {
    if (!classIds.length) return new Map<number, TaxRate>()
    const timestamp = databaseDate(now.toJSDate())
    const rates = await TaxRate.query({ client: trx })
      .whereIn('tax_class_id', classIds)
      .where('is_active', true)
      .where('starts_at', '<=', timestamp)
      .where((q) => q.whereNull('ends_at').orWhere('ends_at', '>', timestamp))
    const result = new Map<number, TaxRate>()
    for (const classId of classIds) {
      const matching = rates.filter((rate) => rate.taxClassId === classId)
      if (matching.length !== 1)
        throw new AppException('TAX_CONFIGURATION', 'Tax configuration needs review', 503)
      result.set(classId, matching[0])
    }
    return result
  }
}

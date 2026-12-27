import { BaseTransformer } from '@adonisjs/core/transformers'
import type TaxRate from '#models/tax_rate'
export default class TaxRateTransformer extends BaseTransformer<TaxRate> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'taxClassId',
      'name',
      'rateBps',
      'inclusive',
      'startsAt',
      'endsAt',
      'isActive',
    ])
  }
}

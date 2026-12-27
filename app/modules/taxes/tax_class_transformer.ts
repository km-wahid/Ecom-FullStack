import { BaseTransformer } from '@adonisjs/core/transformers'
import type TaxClass from '#models/tax_class'
export default class TaxClassTransformer extends BaseTransformer<TaxClass> {
  toObject() {
    return this.pick(this.resource, ['id', 'name', 'code'])
  }
}

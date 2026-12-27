import { BaseTransformer } from '@adonisjs/core/transformers'
import type { CheckoutQuote } from './quote_service.js'
export default class QuoteTransformer extends BaseTransformer<CheckoutQuote> {
  toObject() {
    return this.pick(this.resource, [
      'currency',
      'quotedAt',
      'addressId',
      'areaId',
      'zoneId',
      'minDeliveryDays',
      'maxDeliveryDays',
      'items',
      'subtotal',
      'discount',
      'tax',
      'includedTax',
      'deliveryFee',
      'total',
      'freeDeliveryThreshold',
      'remainingForFreeDelivery',
    ])
  }
}

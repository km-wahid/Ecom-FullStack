import { BaseTransformer } from '@adonisjs/core/transformers'
import type { CartView } from './cart_service.js'
export default class CartTransformer extends BaseTransformer<CartView> {
  toObject() {
    return this.pick(this.resource, [
      'publicId',
      'expiresAt',
      'items',
      'itemCount',
      'subtotal',
      'currency',
      'canCheckout',
    ])
  }
}

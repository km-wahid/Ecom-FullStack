import { BaseTransformer } from '@adonisjs/core/transformers'
import type Order from '#models/order'
export default class OrderTransformer extends BaseTransformer<Order> {
  toObject() {
    return this.pick(this.resource, [
      'publicId',
      'orderNo',
      'currency',
      'subtotal',
      'discount',
      'deliveryFee',
      'tax',
      'total',
      'status',
      'paymentStatus',
      'reservationExpiresAt',
      'placedAt',
      'confirmedAt',
      'cancelledAt',
    ])
  }
}

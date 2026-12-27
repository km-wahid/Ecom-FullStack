import { BaseTransformer } from '@adonisjs/core/transformers'
import type DeliveryZone from '#models/delivery_zone'
export default class ZoneTransformer extends BaseTransformer<DeliveryZone> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'name',
      'fee',
      'freeDeliveryThreshold',
      'minDays',
      'maxDays',
      'codAvailable',
      'isActive',
    ])
  }
}

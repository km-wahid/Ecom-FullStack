import { BaseTransformer } from '@adonisjs/core/transformers'
import type DeliveryArea from '#models/delivery_area'
export default class AreaTransformer extends BaseTransformer<DeliveryArea> {
  toObject() {
    return this.pick(this.resource, ['id', 'parentId', 'name', 'code', 'kind', 'isActive'])
  }
}

import { BaseTransformer } from '@adonisjs/core/transformers'
import type Address from '#models/address'
import AreaTransformer from './area_transformer.js'
export default class AddressTransformer extends BaseTransformer<Address> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'label',
        'recipientName',
        'phone',
        'areaId',
        'addressLine',
        'postalCode',
        'isDefault',
      ]),
      landmark: this.resource.landmark ?? null,
      area: AreaTransformer.transform(this.whenLoaded(this.resource.area)),
    }
  }
}

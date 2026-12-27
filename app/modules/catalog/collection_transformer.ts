import { BaseTransformer } from '@adonisjs/core/transformers'
import type Collection from '#models/collection'
export default class CollectionTransformer extends BaseTransformer<Collection> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'name',
      'slug',
      'description',
      'isActive',
      'startsAt',
      'endsAt',
    ])
  }
}

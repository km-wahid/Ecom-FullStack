import { BaseTransformer } from '@adonisjs/core/transformers'
import AttributeValueTransformer from './attribute_value_transformer.js'
import type Attribute from '#models/attribute'
export default class AttributeTransformer extends BaseTransformer<Attribute> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'name', 'slug']),
      values: AttributeValueTransformer.transform(this.whenLoaded(this.resource.values)),
    }
  }
}

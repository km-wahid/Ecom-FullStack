import { BaseTransformer } from '@adonisjs/core/transformers'
import type AttributeValue from '#models/attribute_value'
export default class AttributeValueTransformer extends BaseTransformer<AttributeValue> {
  toObject() {
    return this.pick(this.resource, ['id', 'attributeId', 'value', 'sortOrder'])
  }
}

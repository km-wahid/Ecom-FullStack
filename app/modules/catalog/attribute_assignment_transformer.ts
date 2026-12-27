import { BaseTransformer } from '@adonisjs/core/transformers'
import type ProductAttributeValue from '#models/product_attribute_value'
import type VariantAttributeValue from '#models/variant_attribute_value'
export default class AttributeAssignmentTransformer extends BaseTransformer<
  ProductAttributeValue | VariantAttributeValue
> {
  toObject() {
    return {
      attributeId: this.resource.attributeId,
      valueId: this.resource.attributeValueId,
      name: this.resource.attribute.name,
      slug: this.resource.attribute.slug,
      value: this.resource.attributeValue.value,
    }
  }
}

import AttributeAssignmentTransformer from './attribute_assignment_transformer.js'
import type ProductVariant from '#models/product_variant'
import { DateTime } from 'luxon'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { currentPrice } from './catalog_rules.js'

export default class VariantTransformer extends BaseTransformer<ProductVariant> {
  constructor(
    variant: ProductVariant,
    protected now = DateTime.utc()
  ) {
    super(variant)
  }
  toObject() {
    const availableQty = Math.max(0, this.resource.stockQty - this.resource.reservedQty)
    return {
      ...this.pick(this.resource, [
        'id',
        'sku',
        'optionSignature',
        'price',
        'compareAtPrice',
        'minPurchaseQty',
      ]),
      maxPurchaseQty: null as number | null,
      attributes: AttributeAssignmentTransformer.transform(
        this.whenLoaded(this.resource.attributeValues)
      ),
      currentPrice: currentPrice(this.resource, this.now),
      availableQty,
      inStock: availableQty >= this.resource.minPurchaseQty,
    }
  }
}

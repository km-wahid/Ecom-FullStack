import ImageTransformer from './image_transformer.js'
import AttributeAssignmentTransformer from './attribute_assignment_transformer.js'
import type Product from '#models/product'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { DateTime } from 'luxon'
import CategoryTransformer from './category_transformer.js'
import BrandTransformer from './brand_transformer.js'
import VariantTransformer from './variant_transformer.js'

export default class ProductTransformer extends BaseTransformer<Product> {
  constructor(
    product: Product,
    protected now = DateTime.utc()
  ) {
    super(product)
  }
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'name',
        'slug',
        'summary',
        'publishedAt',
        'seoTitle',
        'seoDescription',
      ]),
      images: ImageTransformer.transform(this.whenLoaded(this.resource.images)),
      attributes: AttributeAssignmentTransformer.transform(
        this.whenLoaded(this.resource.attributeValues)
      ),
      category: CategoryTransformer.transform(this.whenLoaded(this.resource.category)),
      brand: BrandTransformer.transform(this.whenLoaded(this.resource.brand)),
      // Include the nested option assignments required by the public API contract.
      variants: VariantTransformer.transform(
        this.whenLoaded(this.resource.variants),
        this.now
      )?.depth(2),
    }
  }
}

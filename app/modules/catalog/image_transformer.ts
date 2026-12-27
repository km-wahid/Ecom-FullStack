import { BaseTransformer } from '@adonisjs/core/transformers'
import type ProductImage from '#models/product_image'
export default class ImageTransformer extends BaseTransformer<ProductImage> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'productId', 'variantId', 'altText', 'sortOrder']),
      url: `/api/v1/products/${this.resource.productId}/images/${this.resource.id}/content`,
    }
  }
}

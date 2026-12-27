import { BaseTransformer } from '@adonisjs/core/transformers'
import type Review from '#models/review'
export default class ReviewTransformer extends BaseTransformer<Review> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'productId', 'rating', 'body', 'createdAt', 'updatedAt']),
      verifiedPurchase: true,
    }
  }
}

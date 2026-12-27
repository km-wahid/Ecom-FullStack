import OwnReviewTransformer from './own_review_transformer.js'
export default class AdminReviewTransformer extends OwnReviewTransformer {
  toObject() {
    return {
      ...super.toObject(),
      ...this.pick(this.resource, ['userId', 'moderatedBy', 'moderatedAt', 'moderationNote']),
    }
  }
}

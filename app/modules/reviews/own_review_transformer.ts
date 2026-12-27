import ReviewTransformer from './review_transformer.js'
export default class OwnReviewTransformer extends ReviewTransformer {
  toObject() {
    return { ...super.toObject(), ...this.pick(this.resource, ['orderItemId', 'status']) }
  }
}

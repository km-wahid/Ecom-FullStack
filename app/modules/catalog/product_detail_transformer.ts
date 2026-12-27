import ProductTransformer from './product_transformer.js'

export default class ProductDetailTransformer extends ProductTransformer {
  toObject() {
    return { ...super.toObject(), description: this.resource.description }
  }
}

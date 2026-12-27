import ProductTransformer from './product_detail_transformer.js'
import AdminVariantTransformer from './admin_variant_transformer.js'

export default class AdminProductTransformer extends ProductTransformer {
  toObject() {
    return {
      ...super.toObject(),
      ...this.pick(this.resource, [
        'status',
        'categoryId',
        'brandId',
        'taxClassId',
        'keywords',
        'createdAt',
        'updatedAt',
      ]),
      variants: AdminVariantTransformer.transform(
        this.whenLoaded(this.resource.variants),
        this.now
      )?.depth(2),
    }
  }
}

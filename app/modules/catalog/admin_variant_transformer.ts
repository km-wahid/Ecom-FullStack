import VariantTransformer from './variant_transformer.js'

export default class AdminVariantTransformer extends VariantTransformer {
  toObject() {
    return {
      ...super.toObject(),
      ...this.pick(this.resource, [
        'productId',
        'salePrice',
        'saleStartsAt',
        'saleEndsAt',
        'costPrice',
        'stockQty',
        'reservedQty',
        'lowStockThreshold',
        'isActive',
      ]),
    }
  }
}

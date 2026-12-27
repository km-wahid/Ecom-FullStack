import OrderTransformer from './order_transformer.js'
export default class AdminOrderSummaryTransformer extends OrderTransformer {
  toObject() {
    return {
      ...super.toObject(),
      id: this.resource.id,
      contact: this.resource.contactSnapshot,
      updatedAt: this.resource.updatedAt,
    }
  }
}

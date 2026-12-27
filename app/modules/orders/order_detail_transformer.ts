import OrderTransformer from './order_transformer.js'
export default class OrderDetailTransformer extends OrderTransformer {
  toObject() {
    const method = this.resource.payments?.[0]?.methodSnapshot as { kind?: string } | undefined
    return {
      paymentMethodKind: method?.kind ?? null,
      canCancel: this.resource.status === 'pending_confirmation',
      ...super.toObject(),
      contact: this.resource.contactSnapshot,
      shipping: this.resource.shippingSnapshot,
      delivery: this.resource.deliverySnapshot,
      items: this.resource.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        sku: item.sku,
        options: item.optionsSnapshot,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        discount: item.discount,
        tax: item.tax,
        taxDetails: item.taxSnapshot,
        lineTotal: item.lineTotal,
      })),
      history: this.resource.statusHistory.map((entry) => ({
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        createdAt: entry.createdAt.toISO(),
      })),
    }
  }
}

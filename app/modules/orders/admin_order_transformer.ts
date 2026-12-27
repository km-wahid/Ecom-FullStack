import OrderDetailTransformer from './order_detail_transformer.js'
export default class AdminOrderTransformer extends OrderDetailTransformer {
  toObject() {
    return {
      ...super.toObject(),
      id: this.resource.id,
      updatedAt: this.resource.updatedAt,
      userId: this.resource.userId,
      paymentResolutionRequired: this.resource.paymentResolutionRequired,
      history: this.resource.statusHistory.map((entry) => ({
        id: entry.id,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        note: entry.note,
        actorType: entry.actorType,
        actorAdminId: entry.actorAdminId,
        actorUserId: entry.actorUserId,
        systemAction: entry.systemAction,
        createdAt: entry.createdAt.toISO(),
      })),
    }
  }
}

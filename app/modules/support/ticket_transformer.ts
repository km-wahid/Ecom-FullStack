import { BaseTransformer } from '@adonisjs/core/transformers'
import type SupportTicket from '#models/support_ticket'
export default class TicketTransformer extends BaseTransformer<SupportTicket> {
  toObject() {
    return this.pick(this.resource, [
      'publicId',
      'orderId',
      'subject',
      'status',
      'closedAt',
      'createdAt',
      'updatedAt',
    ])
  }
}

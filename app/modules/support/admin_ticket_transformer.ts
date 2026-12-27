import TicketTransformer from './ticket_transformer.js'
export default class AdminTicketTransformer extends TicketTransformer {
  toObject() {
    const contact = this.resource.contactSnapshot as Record<string, unknown>
    return {
      ...super.toObject(),
      ...this.pick(this.resource, ['userId', 'assignedTo', 'anonymizedAt']),
      contact: {
        name: contact.name ?? null,
        email: contact.email ?? null,
        phone: contact.phone ?? null,
      },
    }
  }
}

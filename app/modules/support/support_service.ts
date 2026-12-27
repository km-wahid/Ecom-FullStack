import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import User from '#models/user'
import Order from '#models/order'
import SupportTicket from '#models/support_ticket'
import SupportMessage from '#models/support_message'
import AuditLog from '#models/audit_log'
import AppException from '#exceptions/app_exception'
import { sha256 } from '../orders/commerce_rules.js'
import { requireAdmin } from '../orders/commerce_database.js'
export type SupportIdentity = { userId?: number; credential?: string }
type Contact = { name: string; email?: string; phone?: string }
export default class SupportService {
  private authorize(ticket: SupportTicket, identity: SupportIdentity) {
    if (ticket.userId !== null && ticket.userId === identity.userId) return
    const contact = ticket.contactSnapshot as Record<string, unknown>
    const expected = contact.guestAccessHash
    if (
      ticket.userId === null &&
      typeof expected === 'string' &&
      expected.length === 64 &&
      identity.credential &&
      timingSafeEqual(Buffer.from(expected), Buffer.from(sha256(identity.credential)))
    )
      return
    throw new AppException('TICKET_NOT_FOUND', 'Support ticket not found', 404)
  }
  async ticket(publicId: string, identity: SupportIdentity, admin = false) {
    const ticket = await SupportTicket.query().where('public_id', publicId).first()
    if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Support ticket not found', 404)
    if (!admin) this.authorize(ticket, identity)
    return ticket
  }
  list(filters: { status?: string; page?: number; perPage?: number }, userId?: number) {
    const query = SupportTicket.query()
    if (userId !== undefined) query.where('user_id', userId)
    if (filters.status) query.where('status', filters.status)
    return query.orderBy('id', 'desc').paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  async create(
    userId: number | undefined,
    input: {
      subject: string
      body: string
      contact?: Contact
      orderId?: number
      orderAccessCredential?: string
    }
  ) {
    return db.transaction(async (trx) => {
      let contact: Contact
      if (userId) {
        const user = await User.query({ client: trx }).where('id', userId).forUpdate().firstOrFail()
        if (user.deletedAt || user.status !== 'active')
          throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
        contact = {
          name: user.fullName ?? 'Customer',
          ...(user.email ? { email: user.email } : {}),
          ...(user.phone ? { phone: user.phone } : {}),
        }
        const count = await SupportTicket.query({ client: trx })
          .where('user_id', userId)
          .whereNot('status', 'closed')
          .count('* as total')
          .first()
        if (Number(count?.$extras.total) >= 10)
          throw new AppException('TICKET_LIMIT', 'Close existing tickets before opening more', 422)
      } else {
        if (!input.contact)
          throw new AppException('CONTACT_REQUIRED', 'Guests must provide contact details', 422)
        contact = input.contact
      }
      if (input.orderId) {
        const order = await Order.find(input.orderId, { client: trx })
        const owned =
          order &&
          ((userId && order.userId === userId) ||
            (!order.userId &&
              input.orderAccessCredential &&
              order.accessTokenHash === sha256(input.orderAccessCredential)))
        if (!owned) throw new AppException('ORDER_NOT_FOUND', 'Order not found', 404)
      }
      const credential = userId ? null : randomBytes(32).toString('hex')
      const ticket = await SupportTicket.create(
        {
          publicId: randomUUID(),
          userId: userId ?? null,
          orderId: input.orderId ?? null,
          contactSnapshot: {
            ...contact,
            ...(credential ? { guestAccessHash: sha256(credential) } : {}),
          },
          subject: input.subject,
          status: 'open',
        },
        { client: trx }
      )
      await SupportMessage.create(
        {
          ticketId: ticket.id,
          body: input.body,
          isInternal: false,
          actorType: userId ? 'customer' : 'system',
          actorUserId: userId ?? null,
          systemAction: userId ? null : 'guest_support_message',
        },
        { client: trx }
      )
      await ticket.refresh()
      return { ticket, accessCredential: credential }
    })
  }
  async messages(
    publicId: string,
    identity: SupportIdentity,
    page = 1,
    perPage = 20,
    admin = false
  ) {
    const ticket = await this.ticket(publicId, identity, admin)
    const query = SupportMessage.query().where('ticket_id', ticket.id)
    if (!admin) query.where('is_internal', false)
    return query.orderBy('id').paginate(page, perPage)
  }
  private async addMessage(
    trx: TransactionClientContract,
    ticket: SupportTicket,
    body: string,
    actor: { userId?: number; adminId?: number },
    internal: boolean
  ) {
    const count = await SupportMessage.query({ client: trx })
      .where('ticket_id', ticket.id)
      .count('* as total')
      .first()
    if (Number(count?.$extras.total) >= 1000)
      throw new AppException(
        'MESSAGE_LIMIT',
        'This ticket reached its message limit; contact support for assistance',
        422
      )
    const message = await SupportMessage.create(
      {
        ticketId: ticket.id,
        body,
        isInternal: internal,
        actorType: actor.adminId ? 'admin' : actor.userId ? 'customer' : 'system',
        actorAdminId: actor.adminId ?? null,
        actorUserId: actor.userId ?? null,
        systemAction: actor.adminId || actor.userId ? null : 'guest_support_message',
      },
      { client: trx }
    )
    if (ticket.status === 'closed' && !internal)
      await ticket.merge({ status: actor.adminId ? 'in_progress' : 'open', closedAt: null }).save()
    await message.refresh()
    return message
  }
  async reply(publicId: string, identity: SupportIdentity, body: string) {
    return db.transaction(async (trx) => {
      const ticket = await SupportTicket.query({ client: trx })
        .where('public_id', publicId)
        .forUpdate()
        .first()
      if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Support ticket not found', 404)
      this.authorize(ticket, identity)
      return this.addMessage(trx, ticket, body, { userId: ticket.userId ?? undefined }, false)
    })
  }
  async adminReply(adminId: number, publicId: string, body: string, internal = false) {
    return db.transaction(async (trx) => {
      await requireAdmin(trx, adminId, 'support_message.reply')
      const ticket = await SupportTicket.query({ client: trx })
        .where('public_id', publicId)
        .forUpdate()
        .first()
      if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Support ticket not found', 404)
      return this.addMessage(trx, ticket, body, { adminId }, internal)
    })
  }
  async update(
    adminId: number,
    publicId: string,
    input: { status?: string; assignedTo?: number | null }
  ) {
    return db.transaction(async (trx) => {
      await requireAdmin(trx, adminId, 'support_ticket.update')
      if (input.assignedTo) await requireAdmin(trx, input.assignedTo, 'support_ticket.view')
      const ticket = await SupportTicket.query({ client: trx })
        .where('public_id', publicId)
        .forUpdate()
        .first()
      if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Support ticket not found', 404)
      const before = { status: ticket.status, assignedTo: ticket.assignedTo }
      ticket.merge(input)
      ticket.closedAt = ticket.status === 'closed' ? (ticket.closedAt ?? DateTime.utc()) : null
      await ticket.save()
      await AuditLog.create(
        {
          action: 'support_ticket.updated',
          targetType: 'support_ticket',
          targetId: ticket.publicId,
          oldValues: before,
          newValues: { status: ticket.status, assignedTo: ticket.assignedTo },
          actorType: 'admin',
          actorAdminId: adminId,
        },
        { client: trx }
      )
      return ticket
    })
  }
}

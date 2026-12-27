import { databaseDate, encodeJson, decodeJson, readDate } from '../../helpers/database_values.js'
import { randomBytes } from 'node:crypto'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import AppException from '#exceptions/app_exception'

// Only an internal maintenance command calls this; no public HTTP route is exposed.
export default class PrivacyService {
  async anonymize(asOf: Date, apply = false) {
    if (!Number.isFinite(asOf.getTime()) || asOf > new Date())
      throw new AppException('INVALID_RETENTION_DATE', 'Supply a valid past as-of date', 422)
    const setting = await db.from('settings').where('key', 'privacy.retention_days').first()
    const days = decodeJson<{ days?: number } | undefined>(setting?.value)?.days
    if (typeof days !== 'number' || !Number.isSafeInteger(days) || days < 1)
      throw new AppException(
        'RETENTION_NOT_CONFIGURED',
        'Configure the approved retention period before anonymizing data',
        422
      )
    const cutoff = new Date(asOf.getTime() - days * 86400000)
    const candidates = await db
      .from('orders')
      .whereIn('status', ['cancelled', 'delivered'])
      .where('updated_at', '<', databaseDate(cutoff))
      .whereNull('anonymized_at')
      .where('payment_resolution_required', false)
      .orderBy('id')
      .limit(100)
    const result = { eligible: candidates.length, anonymized: 0, blocked: 0, accountsAnonymized: 0 }
    for (const candidate of candidates) {
      await db.transaction(async (trx) => {
        const order = await trx.from('orders').where('id', candidate.id).forUpdate().firstOrFail()
        if (
          order.anonymized_at ||
          order.payment_resolution_required ||
          readDate(order.updated_at) >= cutoff
        )
          return
        const pending = await trx
          .from('payments')
          .where('order_id', order.id)
          .whereIn('status', ['submitted', 'refund_pending'])
          .first()
        if (pending) {
          result.blocked++
          return
        }
        const proof = await trx
          .from('payment_submissions')
          .join('payments', 'payment_submissions.payment_id', 'payments.id')
          .where('payments.order_id', order.id)
          .whereNotNull('payment_submissions.proof_key')
          .first()
        // Storage deletion is deferred. Do not discard keys and falsely claim erasure.
        if (proof) {
          result.blocked++
          return
        }

        const unresolvedRefund = await trx
          .from('refunds')
          .where('order_id', order.id)
          .whereIn('status', ['pending', 'processing'])
          .first()
        const unresolvedReturn = await trx
          .from('returns')
          .where('order_id', order.id)
          .whereIn('status', ['requested', 'approved', 'received'])
          .first()
        if (unresolvedRefund || unresolvedReturn) {
          result.blocked++
          return
        }

        if (!apply) return
        const now = new Date()
        await trx
          .from('orders')
          .where('id', order.id)
          .update({
            contact_snapshot: encodeJson({ anonymized: true }),
            shipping_snapshot: encodeJson({ anonymized: true }),
            anonymized_at: databaseDate(now),
            updated_at: databaseDate(now),
          })
        const paymentRows = await trx.from('payments').where('order_id', order.id).select('id')
        if (paymentRows.length)
          await trx
            .from('payment_submissions')
            .whereIn(
              'payment_id',
              paymentRows.map((payment) => payment.id)
            )
            .update({ sender_number: null, review_note: null, updated_at: databaseDate(now) })

        const tickets = await trx.from('support_tickets').where('order_id', order.id).forUpdate()
        for (const ticket of tickets) {
          await trx
            .from('support_messages')
            .where('ticket_id', ticket.id)
            .update({ body: '[anonymized]', updated_at: databaseDate(now) })
          await trx
            .from('support_tickets')
            .where('id', ticket.id)
            .update({
              contact_snapshot: encodeJson({ anonymized: true }),
              subject: '[anonymized]',
              anonymized_at: databaseDate(now),
              updated_at: databaseDate(now),
            })
        }
        await trx
          .from('notifications')
          .where('order_id', order.id)
          .update({
            recipient_snapshot: encodeJson({ anonymized: true }),
            updated_at: databaseDate(now),
          })

        result.anonymized++
      })
    }
    const deletedUsers = await db
      .from('users')
      .where('deleted_at', '<', databaseDate(cutoff))
      .whereNot('email', 'like', '%@anonymized.invalid')
      .orderBy('id')
      .limit(100)
    for (const candidate of deletedUsers) {
      await db.transaction(async (trx) => {
        const user = await trx.from('users').where('id', candidate.id).forUpdate().firstOrFail()
        const remainingOrder = await trx
          .from('orders')
          .where('user_id', user.id)
          .whereNull('anonymized_at')
          .first()
        const profile = await trx.from('customer_profiles').where('user_id', user.id).first()
        if (remainingOrder || profile?.avatar_key) {
          result.blocked++
          return
        }

        const ticket = await trx
          .from('support_tickets')
          .where('user_id', user.id)
          .whereNull('anonymized_at')
          .first()
        if (ticket) {
          result.blocked++
          return
        }

        if (!apply) return
        await trx.from('addresses').where('user_id', user.id).delete()
        await trx
          .from('customer_profiles')
          .where('user_id', user.id)
          .update({ gender: null, date_of_birth: null, updated_at: databaseDate(new Date()) })
        await trx.from('auth_access_tokens').where('tokenable_id', user.id).delete()
        await trx
          .from('users')
          .where('id', user.id)
          .update({
            email: `deleted-${user.id}@anonymized.invalid`,
            password: await hash.make(randomBytes(32).toString('hex')),
            full_name: null,
            phone: null,
            status: 'suspended',
            updated_at: databaseDate(new Date()),
          })
        result.accountsAnonymized++
      })
    }
    return result
  }
}

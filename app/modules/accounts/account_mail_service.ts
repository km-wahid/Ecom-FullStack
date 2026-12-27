import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import app from '@adonisjs/core/services/app'
import encryption from '@adonisjs/core/services/encryption'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import env from '#start/env'
import OutboxEvent from '#models/outbox_event'
import AppException from '#exceptions/app_exception'
export type AccountMail = {
  to: string
  kind: string
  actor: 'customer' | 'admin'
  token: string
  expiresAt: string
}
export default class AccountMailService {
  requireConfigured() {
    if (app.inProduction || env.get('ACCOUNT_MAIL_DRIVER', 'local') !== 'local')
      throw new AppException(
        'EMAIL_DELIVERY_UNCONFIGURED',
        'Account email delivery is not configured',
        503
      )
  }
  queue(trx: TransactionClientContract, message: AccountMail) {
    this.requireConfigured()
    return OutboxEvent.create(
      {
        eventId: randomUUID(),
        type: 'account.mail',
        payload: { encryptedMail: encryption.encrypt(message) },
        status: 'pending',
        attempts: 0,
        availableAt: DateTime.utc(),
      },
      { client: trx }
    )
  }
  async deliver(limit = 100) {
    this.requireConfigured()
    const directory = resolve(
      app.makePath('.'),
      env.get('ACCOUNT_MAIL_DIRECTORY', 'storage/account-mail')
    )
    await mkdir(directory, { recursive: true, mode: 0o700 })
    const events = await OutboxEvent.query()
      .where('type', 'account.mail')
      .where('status', 'pending')
      .where('available_at', '<=', DateTime.utc().toSQL()!)
      .orderBy('id')
      .limit(limit)
    let delivered = 0
    for (const candidate of events) {
      delivered += await db.transaction(async (trx) => {
        const event = await OutboxEvent.query({ client: trx })
          .where('id', candidate.id)
          .where('status', 'pending')
          .forUpdate()
          .first()
        if (!event) return 0
        const payload = event.payload as Record<string, unknown>
        const message =
          typeof payload.encryptedMail === 'string'
            ? encryption.decrypt<AccountMail>(payload.encryptedMail)
            : null
        if (!message || typeof message.to !== 'string' || !message.to.includes('@'))
          throw new AppException(
            'MAIL_PAYLOAD_INVALID',
            'Account message could not be decrypted',
            503
          )
        if (DateTime.fromISO(message.expiresAt) <= DateTime.utc()) {
          await event
            .merge({
              status: 'failed',
              lastErrorCode: 'ACCOUNT_TOKEN_EXPIRED',
              payload: {},
              processedAt: DateTime.utc(),
            })
            .save()
          return 0
        }
        await writeFile(
          resolve(directory, `${event.eventId}.json`),
          JSON.stringify(message, null, 2) + '\n',
          { mode: 0o600, flag: 'wx' }
        ).catch((error) => {
          if (error.code !== 'EEXIST') throw error
        })
        await event
          .merge({
            status: 'completed',
            attempts: event.attempts + 1,
            processedAt: DateTime.utc(),
            payload: {},
          })
          .save()
        return 1
      })
    }
    return delivered
  }
}

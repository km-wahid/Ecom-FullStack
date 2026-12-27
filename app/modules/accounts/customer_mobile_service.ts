import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { DateTime } from 'luxon'
import app from '@adonisjs/core/services/app'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import limiter from '@adonisjs/limiter/services/main'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import env from '#start/env'
import User from '#models/user'
import AppException from '#exceptions/app_exception'
import { databaseDate, readDate } from '../../helpers/database_values.js'
import AccountSecurityService from './account_security_service.js'
import { authRateKey, requireActive } from './accounts_service.js'

type Purpose = 'signup' | 'change' | 'reset'
type Proof = { challengeId: string; code: string }
const table = 'customer_phone_challenges'
const invalid = () => new AppException('INVALID_PHONE_CODE', 'The code is invalid or expired', 422)

export function customerMobileEnabled() {
  return (
    !app.inProduction &&
    env.get('CUSTOMER_MOBILE_ENABLED', false) &&
    env.get('ACCOUNT_SECURITY_ENABLED', false)
  )
}

export default class CustomerMobileService {
  private security = new AccountSecurityService()

  private requireLocalDelivery() {
    if (!customerMobileEnabled() || app.inProduction)
      throw new AppException(
        'MOBILE_VERIFICATION_UNAVAILABLE',
        'Mobile verification is unavailable',
        503
      )
  }

  async start(purpose: Purpose, phone: string, actor?: User) {
    this.requireLocalDelivery()
    await limiter
      .use({ requests: 3, duration: '15 minutes' })
      .consume(authRateKey('customer-mobile-send', purpose, phone))
    if (actor)
      await limiter
        .use({ requests: 5, duration: '15 minutes' })
        .consume(authRateKey('customer-mobile-account', String(actor.id)))
    const challengeId = randomUUID()
    const owner = await User.query().where('phone', phone).whereNotNull('phone_verified_at').first()
    if (purpose === 'reset' && (!owner || owner.status !== 'active' || owner.deletedAt))
      return challengeId
    if (purpose === 'signup' && owner) return challengeId
    const account = purpose === 'reset' ? owner : actor
    const state = account ? await this.security.loginState('customer', account.id) : null
    const version = state?.version ?? null
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    const expiresAt = new Date(Date.now() + 10 * 60_000)
    await db.table(table).insert({
      id: challengeId,
      purpose,
      user_id: account?.id ?? null,
      phone,
      proof: authRateKey('customer-mobile-code', challengeId, code),
      account_version: version,
      expires_at: databaseDate(expiresAt),
    })
    const dir = app.makePath('storage/account-mail', 'sms')
    await mkdir(dir, { recursive: true, mode: 0o700 })
    await writeFile(
      app.makePath(dir, challengeId + '.json'),
      JSON.stringify({
        to: phone,
        purpose,
        code,
        expiresAt: expiresAt.toISOString(),
      }),
      { mode: 0o600, flag: 'wx' }
    )
    return challengeId
  }

  private async consume<T>(
    purpose: Purpose,
    { challengeId, code }: Proof,
    work: (trx: TransactionClientContract, phone: string, user: User | null) => Promise<T>,
    actorId?: number
  ) {
    this.requireLocalDelivery()
    await limiter
      .use({ requests: 5, duration: '15 minutes' })
      .consume(authRateKey('customer-mobile-attempt', challengeId))
    const initial = await db.from(table).where('id', challengeId).where('purpose', purpose).first()
    if (!initial || (actorId !== undefined && initial.user_id !== actorId)) throw invalid()
    return db.transaction(async (trx) => {
      const user = initial.user_id
        ? await User.query({ client: trx }).where('id', initial.user_id).forUpdate().first()
        : null
      if (initial.user_id && !user) throw invalid()
      if (user) requireActive(user)
      const row = await trx.from(table).where('id', challengeId).forUpdate().first()
      if (
        !row ||
        readDate(row.expires_at) <= new Date() ||
        !timingSafeEqual(
          Buffer.from(row.proof),
          Buffer.from(authRateKey('customer-mobile-code', challengeId, code))
        )
      )
        throw invalid()
      if (user) {
        const state = await trx.from('account_security_states').where('user_id', user.id).first()
        if ((state?.version ?? 0) !== row.account_version) throw invalid()
      }
      const result = await work(trx, row.phone, user)
      await trx.from(table).where('id', challengeId).delete()
      return result
    })
  }

  async signup(
    input: Proof & { fullName: string; email?: string; phone: string; password: string }
  ) {
    return this.consume('signup', input, async (trx, phone) => {
      if (phone !== input.phone) throw invalid()
      return User.create(
        {
          fullName: input.fullName,
          email: input.email ?? null,
          phone,
          phoneVerifiedAt: DateTime.utc(),
          password: input.password,
          status: 'active',
        },
        { client: trx }
      )
    })
  }

  async change(id: number, proof: Proof, currentPassword: string) {
    return this.consume(
      'change',
      proof,
      async (trx, phone, user) => {
        if (!user || !(await hash.verify(user.password, currentPassword)))
          throw new AppException('INVALID_CREDENTIALS', 'Current password is incorrect', 401)
        await user.merge({ phone, phoneVerifiedAt: DateTime.utc() }).save()
        await this.security.invalidate('customer', user.id, trx)
        return user
      },
      id
    )
  }

  async reset(proof: Proof, password: string) {
    await this.consume('reset', proof, async (trx, phone, user) => {
      if (!user?.phoneVerifiedAt || user.phone !== phone) throw invalid()
      await user.merge({ password }).save()
      await this.security.invalidate('customer', user.id, trx)
    })
  }
}

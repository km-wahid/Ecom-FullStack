import app from '@adonisjs/core/services/app'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { DateTime } from 'luxon'
import hash from '@adonisjs/core/services/hash'
import encryption from '@adonisjs/core/services/encryption'
import limiter from '@adonisjs/limiter/services/main'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import env from '#start/env'
import User from '#models/user'
import Admin from '#models/admin'
import AccountSecurityState from '#models/account_security_state'
import AccountActionToken from '#models/account_action_token'
import AuditLog from '#models/audit_log'
import AppException from '#exceptions/app_exception'
import AccountMailService from './account_mail_service.js'
import { authRateKey, requireActive } from './accounts_service.js'
import { sha256 } from '../orders/commerce_rules.js'
import { newMfaSecret, matchingTotp } from './totp.js'
export type AccountKind = 'customer' | 'admin'
export type SessionClaim = { accountId: number; version: number; mfaVerified: boolean }
export function validSessionClaim(
  claim: unknown,
  id: number,
  version: number,
  mfaEnabled: boolean
) {
  if (!claim || typeof claim !== 'object') return false
  const value = claim as Partial<SessionClaim>
  return (
    value.accountId === id &&
    value.version === version &&
    (!mfaEnabled || value.mfaVerified === true)
  )
}
export default class AccountSecurityService {
  enabled() {
    return env.get('ACCOUNT_SECURITY_ENABLED', false)
  }
  requireEnabled() {
    if (!this.enabled())
      throw new AppException(
        'ACCOUNT_SECURITY_DISABLED',
        'Account security awaits approved schema activation',
        503
      )
  }
  private query(kind: AccountKind, id: number, trx?: TransactionClientContract) {
    return AccountSecurityState.query(trx ? { client: trx } : {}).where(
      kind === 'customer' ? 'user_id' : 'admin_id',
      id
    )
  }
  async loginState(kind: AccountKind, id: number) {
    if (!this.enabled()) return { version: 0, mfaEnabled: false }
    const state = await this.query(kind, id).first()
    return { version: state?.version ?? 0, mfaEnabled: !!state?.mfaSecret }
  }
  async verifiedLoginState(kind: AccountKind, account: User | Admin) {
    if (kind === 'admin' && app.inProduction) this.requireEnabled()
    if (!this.enabled()) return { version: 0, mfaEnabled: false }
    return db.transaction(async (trx) => {
      const current =
        kind === 'admin'
          ? await Admin.query({ client: trx }).where('id', account.id).forUpdate().first()
          : await User.query({ client: trx }).where('id', account.id).forUpdate().first()
      if (!current || current.password !== account.password)
        throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
      requireActive(current)
      const state = await this.query(kind, account.id, trx).first()
      return { version: state?.version ?? 0, mfaEnabled: !!state?.mfaSecret }
    })
  }
  async sessionValid(kind: AccountKind, id: number, claim: unknown) {
    if (!this.enabled()) return true
    const state = await this.loginState(kind, id)
    return validSessionClaim(claim, id, state.version, state.mfaEnabled)
  }
  private async lockedState(
    kind: AccountKind,
    id: number,
    trx: TransactionClientContract,
    active = true
  ) {
    const account =
      kind === 'admin'
        ? await Admin.query({ client: trx }).where('id', id).forUpdate().first()
        : await User.query({ client: trx }).where('id', id).forUpdate().first()
    if (!account) throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
    if (active) requireActive(account)
    let state = await this.query(kind, id, trx).forUpdate().first()
    if (!state)
      state = await AccountSecurityState.create(
        {
          actorType: kind,
          userId: kind === 'customer' ? id : null,
          adminId: kind === 'admin' ? id : null,
          version: 0,
          mfaSecret: null,
          mfaPendingSecret: null,
          mfaPendingExpiresAt: null,
          mfaCounter: null,
          recoveryCodeHashes: [],
        },
        { client: trx }
      )
    return { account, state }
  }
  async invalidate(kind: AccountKind, id: number, trx: TransactionClientContract) {
    if (!this.enabled()) return
    const { state } = await this.lockedState(kind, id, trx, false)
    await state.merge({ version: state.version + 1 }).save()
  }
  private audit(trx: TransactionClientContract, kind: AccountKind, id: number, action: string) {
    return AuditLog.create(
      {
        action,
        targetType: kind,
        targetId: String(id),
        actorType: kind === 'admin' ? 'admin' : 'customer',
        actorAdminId: kind === 'admin' ? id : null,
        actorUserId: kind === 'customer' ? id : null,
      },
      { client: trx }
    )
  }
  async changeCustomerPassword(id: number, currentPassword: string, password: string) {
    this.requireEnabled()
    await db.transaction(async (trx) => {
      const { account, state } = await this.lockedState('customer', id, trx)
      await this.checkPassword(account, currentPassword)
      account.password = password
      await account.save()
      await state.merge({ version: state.version + 1 }).save()
      await this.audit(trx, 'customer', id, 'account.password_changed')
    })
  }

  async requestToken(
    kind: AccountKind,
    email: string,
    action: 'password_reset' | 'email_verification'
  ) {
    this.requireEnabled()
    new AccountMailService().requireConfigured()
    const throttle = limiter.use({ requests: 3, duration: '15 minutes' })
    await throttle.consume(authRateKey('account-action', kind, action, email))
    const account =
      kind === 'admin'
        ? await Admin.query()
            .where('email', email)
            .where('status', 'active')
            .whereNull('deleted_at')
            .first()
        : await User.query()
            .where('email', email)
            .where('status', 'active')
            .whereNull('deleted_at')
            .first()
    if (
      !account ||
      (account instanceof User &&
        (action === 'email_verification'
          ? account.emailVerifiedAt
          : env.get('CUSTOMER_MOBILE_ENABLED', false) && !account.emailVerifiedAt))
    )
      return
    await db.transaction(async (trx) => {
      const { account: current, state } = await this.lockedState(kind, account.id, trx)
      if (!current.email || current.email !== email) return
      const now = DateTime.utc()
      const expiresAt = now.plus(action === 'password_reset' ? { hours: 1 } : { hours: 24 })
      await AccountActionToken.query({ client: trx })
        .where(kind === 'customer' ? 'user_id' : 'admin_id', account.id)
        .where('kind', action)
        .whereNull('used_at')
        .update({ usedAt: now })
      const token = randomBytes(32).toString('hex')
      await AccountActionToken.create(
        {
          actorType: kind,
          userId: kind === 'customer' ? account.id : null,
          adminId: kind === 'admin' ? account.id : null,
          kind: action,
          email: current.email,
          tokenHash: sha256(token),
          version: state.version,
          expiresAt,
        },
        { client: trx }
      )
      await new AccountMailService().queue(trx, {
        to: current.email,
        actor: kind,
        kind: action,
        token,
        expiresAt: expiresAt.toISO()!,
      })
    })
  }
  async consumeToken(
    kind: AccountKind,
    action: 'password_reset' | 'email_verification',
    token: string,
    password?: string
  ) {
    this.requireEnabled()
    const fail = () =>
      new AppException('INVALID_ACTION_TOKEN', 'This link is invalid, expired or already used', 422)
    const initial = await AccountActionToken.query()
      .where('actor_type', kind)
      .where('kind', action)
      .where('token_hash', sha256(token))
      .first()
    if (!initial) throw fail()
    return db.transaction(async (trx) => {
      const id = (kind === 'customer' ? initial.userId : initial.adminId)!
      const { account, state } = await this.lockedState(kind, id, trx)
      const record = await AccountActionToken.query({ client: trx })
        .where('id', initial.id)
        .forUpdate()
        .firstOrFail()
      if (
        record.usedAt ||
        record.expiresAt <= DateTime.utc() ||
        record.version !== state.version ||
        record.email !== account.email
      )
        throw fail()
      if (action === 'password_reset') {
        if (!password) throw fail()
        if (kind === 'admin' && password.length < 12)
          throw new AppException(
            'INVALID_PASSWORD',
            'Admin passwords require at least twelve characters',
            422
          )
        account.password = password
        await account.save()
        await state
          .merge({ version: state.version + 1, mfaPendingSecret: null, mfaPendingExpiresAt: null })
          .save()
        await AccountActionToken.query({ client: trx })
          .where(kind === 'customer' ? 'user_id' : 'admin_id', id)
          .whereNull('used_at')
          .update({ usedAt: DateTime.utc() })
      } else {
        if (!(account instanceof User)) throw fail()
        account.emailVerifiedAt = DateTime.utc()
        await account.save()
        await record.merge({ usedAt: DateTime.utc() }).save()
      }
      await this.audit(
        trx,
        kind,
        id,
        action === 'password_reset' ? 'account.password_reset' : 'account.email_verified'
      )
    })
  }
  private async attempt<T>(id: number, work: (trx: TransactionClientContract) => Promise<T>) {
    this.requireEnabled()
    const failures = limiter.use({ requests: 5, duration: '15 minutes' })
    const [error, result] = await failures.penalize(authRateKey('mfa-attempt', String(id)), () =>
      db.transaction(work)
    )
    if (error) throw error
    return result!
  }
  private async checkPassword(admin: User | Admin, password: string) {
    if (!(await hash.verify(admin.password, password)))
      throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
  }
  private factor(state: AccountSecurityState, code: string) {
    const secret = state.mfaSecret ? encryption.decrypt<string>(state.mfaSecret) : null
    if (!state.mfaSecret) throw new AppException('MFA_NOT_ENABLED', 'MFA is not enabled', 409)
    if (!secret) throw new AppException('MFA_CONFIGURATION', 'MFA configuration needs review', 503)
    const counter = matchingTotp(secret, code, Date.now(), state.mfaCounter)
    if (counter !== null) {
      state.mfaCounter = counter
      return
    }
    if (/^[a-f0-9]{32}$/.test(code)) {
      const digest = sha256(code)
      const index = state.recoveryCodeHashes.findIndex((value) =>
        timingSafeEqual(Buffer.from(value), Buffer.from(digest))
      )
      if (index >= 0) {
        state.recoveryCodeHashes = state.recoveryCodeHashes.filter(
          (_, position) => position !== index
        )
        return
      }
    }
    throw new AppException('INVALID_MFA_CODE', 'Invalid or previously used MFA code', 401)
  }
  private recoveryCodes(state: AccountSecurityState) {
    const codes = Array.from({ length: 10 }, () => randomBytes(16).toString('hex'))
    state.recoveryCodeHashes = codes.map(sha256)
    return codes
  }
  async status(id: number) {
    this.requireEnabled()
    const state = await this.query('admin', id).first()
    return {
      enabled: !!state?.mfaSecret,
      pending:
        !!state?.mfaPendingSecret &&
        !!state.mfaPendingExpiresAt &&
        state.mfaPendingExpiresAt > DateTime.utc(),
      recoveryCodesRemaining: state?.recoveryCodeHashes.length ?? 0,
    }
  }
  async setup(id: number, password: string) {
    return this.attempt(id, async (trx) => {
      const { account, state } = await this.lockedState('admin', id, trx)
      await this.checkPassword(account, password)
      if (state.mfaSecret)
        throw new AppException(
          'MFA_ALREADY_ENABLED',
          'Disable existing MFA before setting it up again'
        )
      const secret = newMfaSecret()
      await state
        .merge({
          mfaPendingSecret: encryption.encrypt(secret),
          mfaPendingExpiresAt: DateTime.utc().plus({ minutes: 10 }),
        })
        .save()
      return {
        secret,
        otpauthUri: `otpauth://totp/${encodeURIComponent(`ChinaShop:${account.email}`)}?secret=${secret}&issuer=ChinaShop&algorithm=SHA1&digits=6&period=30`,
      }
    })
  }
  async confirm(id: number, password: string, code: string) {
    return this.attempt(id, async (trx) => {
      const { account, state } = await this.lockedState('admin', id, trx)
      await this.checkPassword(account, password)
      const secret = state.mfaPendingSecret
        ? encryption.decrypt<string>(state.mfaPendingSecret)
        : null
      if (!secret || !state.mfaPendingExpiresAt || state.mfaPendingExpiresAt <= DateTime.utc())
        throw new AppException('MFA_SETUP_EXPIRED', 'Start MFA setup again', 422)
      const counter = matchingTotp(secret, code)
      if (counter === null) throw new AppException('INVALID_MFA_CODE', 'Invalid MFA code', 401)
      const recoveryCodes = this.recoveryCodes(state)
      await state
        .merge({
          mfaSecret: state.mfaPendingSecret,
          mfaCounter: counter,
          mfaPendingSecret: null,
          mfaPendingExpiresAt: null,
          version: state.version + 1,
        })
        .save()
      await this.audit(trx, 'admin', id, 'admin.mfa_enabled')
      return { version: state.version, recoveryCodes }
    })
  }
  async challenge(id: number, version: number, code: string) {
    return this.attempt(id, async (trx) => {
      const { account, state } = await this.lockedState('admin', id, trx)
      if (state.version !== version)
        throw new AppException('MFA_CHALLENGE_EXPIRED', 'Sign in again', 401)
      this.factor(state, code)
      await state.save()
      account.lastLoginAt = DateTime.utc()
      await account.save()
      return { admin: account as Admin, version: state.version }
    })
  }
  async changeMfa(id: number, password: string, code: string, disable: boolean) {
    return this.attempt(id, async (trx) => {
      const { account, state } = await this.lockedState('admin', id, trx)
      await this.checkPassword(account, password)
      this.factor(state, code)
      const recoveryCodes = disable ? [] : this.recoveryCodes(state)
      if (disable)
        state.merge({
          mfaSecret: null,
          mfaPendingSecret: null,
          mfaPendingExpiresAt: null,
          mfaCounter: null,
          recoveryCodeHashes: [],
        })
      state.version++
      await state.save()
      await this.audit(
        trx,
        'admin',
        id,
        disable ? 'admin.mfa_disabled' : 'admin.mfa_recovery_rotated'
      )
      return { version: state.version, recoveryCodes }
    })
  }
}

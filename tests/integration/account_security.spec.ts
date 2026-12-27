import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import testUtils from '@adonisjs/core/services/test_utils'
import encryption from '@adonisjs/core/services/encryption'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import User from '#models/user'
import Admin from '#models/admin'
import State from '#models/account_security_state'
import Token from '#models/account_action_token'
import OutboxEvent from '#models/outbox_event'
import Security from '../../app/modules/accounts/account_security_service.js'
import Mail from '../../app/modules/accounts/account_mail_service.js'
import type { AccountMail } from '../../app/modules/accounts/account_mail_service.js'
import AccountsController from '../../app/modules/accounts/accounts_controller.js'
import SecurityController from '../../app/modules/accounts/security_controller.js'
import Administration from '../../app/modules/accounts/administration_service.js'
import { sessionRequest } from '../helpers/session_request.js'
import AuthMiddleware from '#middleware/auth_middleware'
import { sha256 } from '../../app/modules/orders/commerce_rules.js'
import { totp } from '../../app/modules/accounts/totp.js'

const enabled = process.env.RUN_DB_TESTS === 'true' && env.get('ACCOUNT_SECURITY_ENABLED', false)
if (
  enabled &&
  (env.get('NODE_ENV') !== 'test' || !env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3'))
)
  throw new Error('Account security tests require an approved, isolated SQLite test schema')
const security = new Security()
async function user() {
  return User.create({
    fullName: 'Buyer',
    email: `${randomUUID()}@buyer.invalid`,
    password: 'buyer-password',
    status: 'active',
  })
}
async function admin() {
  return Admin.create({
    fullName: 'Staff',
    email: `${randomUUID()}@staff.invalid`,
    password: 'staff-password-long',
    status: 'active',
    isSuperAdmin: true,
  })
}
async function message(email: string) {
  const events = await OutboxEvent.query()
    .where('type', 'account.mail')
    .where('status', 'pending')
    .orderBy('id', 'desc')
  for (const event of events) {
    const payload = event.payload as { encryptedMail?: string }
    const value = payload.encryptedMail
      ? encryption.decrypt<AccountMail>(payload.encryptedMail)
      : null
    if (value?.to === email) return value
  }
  throw new Error('Expected one encrypted account message')
}
async function login(email: string, password: string, adminLogin = false) {
  const csrf = await sessionRequest(async () => {})
  return sessionRequest(
    (ctx) =>
      adminLogin ? new AccountsController().adminLogin(ctx) : new AccountsController().login(ctx),
    {
      sessionId: csrf.session.sessionId,
      method: 'POST',
      token: csrf.request.csrfToken,
      body: { email, password },
    }
  )
}
test.group('Account security — requires separately approved migrations', (group) => {
  group.setup(async () => {
    if (enabled) {
      await testUtils.boot()
      if (
        !(await db.connection().schema.hasTable('account_security_states')) ||
        !(await db.connection().schema.hasTable('account_action_tokens'))
      )
        throw new Error('Approve and apply the two security migrations before running this suite')
    }
  })
  group.each.setup(async () => {
    if (enabled) await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })
  test('reset tokens are hashed, mail is encrypted and reset is single-use and revokes sessions', async ({
    assert,
  }) => {
    const buyer = await user()
    const signedIn = await login(buyer.email!, 'buyer-password')
    await security.requestToken('customer', buyer.email!, 'password_reset')
    await security.requestToken('customer', `${randomUUID()}@unknown.invalid`, 'password_reset')
    const mail = await message(buyer.email!)
    const stored = await Token.findByOrFail('tokenHash', sha256(mail.token))
    assert.notInclude(JSON.stringify(stored.serialize()), mail.token)
    const events = await OutboxEvent.query().where('type', 'account.mail')
    assert.notInclude(JSON.stringify(events.map((event) => event.payload)), mail.token)
    await security.consumeToken('customer', 'password_reset', mail.token, 'new-buyer-password')
    const current = await User.findOrFail(buyer.id)
    assert.isTrue(await hash.verify(current.password, 'new-buyer-password'))
    await assert.rejects(
      () => security.consumeToken('customer', 'password_reset', mail.token, 'another-password'),
      'This link is invalid, expired or already used'
    )
    await sessionRequest(
      async (ctx) => {
        await assert.rejects(() =>
          new AuthMiddleware().handle(ctx, () => new AccountsController().profile(ctx), {
            guard: 'customer',
          })
        )
      },
      { sessionId: signedIn.session.sessionId }
    )
  }).skip(!enabled)
  test('email verification is scoped, expiring and single-use', async ({ assert }) => {
    const buyer = await user()
    await security.requestToken('customer', buyer.email!, 'email_verification')
    const mail = await message(buyer.email!)
    await assert.rejects(
      () => security.consumeToken('admin', 'password_reset', mail.token, 'new-admin-password'),
      'This link is invalid, expired or already used'
    )
    await security.consumeToken('customer', 'email_verification', mail.token)
    const verified = await User.findOrFail(buyer.id)
    assert.isNotNull(verified.emailVerifiedAt)
    await assert.rejects(
      () => security.consumeToken('customer', 'email_verification', mail.token),
      'This link is invalid, expired or already used'
    )
    await security.requestToken('customer', buyer.email!, 'password_reset')
    const reset = await message(buyer.email!)
    const token = await Token.findByOrFail('tokenHash', sha256(reset.token))
    await token.merge({ expiresAt: DateTime.utc().minus({ minutes: 1 }) }).save()
    await assert.rejects(
      () => security.consumeToken('customer', 'password_reset', reset.token, 'new-buyer-password'),
      'This link is invalid, expired or already used'
    )
  }).skip(!enabled)
  test('MFA enrollment encrypts secrets and login grants no admin access before the challenge', async ({
    assert,
  }) => {
    const staff = await admin()
    const setup = await security.setup(staff.id, 'staff-password-long')
    const now = Date.now()
    const code = totp(setup.secret, Math.floor(now / 30000))
    const enrollment = await security.confirm(staff.id, 'staff-password-long', code)
    assert.lengthOf(enrollment.recoveryCodes, 10)
    const state = await State.findByOrFail('adminId', staff.id)
    assert.notEqual(state.mfaSecret, setup.secret)
    assert.notInclude(JSON.stringify(state.recoveryCodeHashes), enrollment.recoveryCodes[0])
    const pending = await login(staff.email, 'staff-password-long', true)
    assert.equal(pending.response.getStatus(), 202)
    await sessionRequest(
      async (ctx) => {
        await assert.rejects(() =>
          new AuthMiddleware().handle(ctx, () => new AccountsController().adminProfile(ctx), {
            guard: 'admin',
          })
        )
      },
      { sessionId: pending.session.sessionId }
    )
    const completed = await sessionRequest((ctx) => new SecurityController().challenge(ctx), {
      sessionId: pending.session.sessionId,
      method: 'POST',
      token: pending.request.csrfToken,
      body: { code: enrollment.recoveryCodes[0] },
    })
    assert.equal(completed.response.getStatus(), 200)
    const next = await login(staff.email, 'staff-password-long', true)
    await assert.rejects(
      () =>
        sessionRequest((ctx) => new SecurityController().challenge(ctx), {
          sessionId: next.session.sessionId,
          method: 'POST',
          token: next.request.csrfToken,
          body: { code: enrollment.recoveryCodes[0] },
        }),
      'Invalid or previously used MFA code'
    )
  }).skip(!enabled)
  test('TOTP counters and recovery code rotation prevent replay, and reset never disables MFA', async ({
    assert,
  }) => {
    const staff = await admin()
    const setup = await security.setup(staff.id, 'staff-password-long')
    const counter = Math.floor(Date.now() / 30000)
    const enrollment = await security.confirm(
      staff.id,
      'staff-password-long',
      totp(setup.secret, counter)
    )
    await assert.rejects(
      () => security.challenge(staff.id, enrollment.version, totp(setup.secret, counter)),
      'Invalid or previously used MFA code'
    )
    const rotated = await security.changeMfa(
      staff.id,
      'staff-password-long',
      enrollment.recoveryCodes[1],
      false
    )
    await assert.rejects(
      () => security.challenge(staff.id, rotated.version, enrollment.recoveryCodes[2]),
      'Invalid or previously used MFA code'
    )
    await security.requestToken('admin', staff.email, 'password_reset')
    const mail = await message(staff.email)
    await security.consumeToken('admin', 'password_reset', mail.token, 'new-staff-password-long')
    const state = await security.loginState('admin', staff.id)
    assert.isTrue(state.mfaEnabled)
    await security.changeMfa(staff.id, 'new-staff-password-long', rotated.recoveryCodes[0], true)
    const disabled = await security.loginState('admin', staff.id)
    assert.isFalse(disabled.mfaEnabled)
  }).skip(!enabled)
  test('staff suspension revokes state without requiring the suspended account to be active', async ({
    assert,
  }) => {
    const owner = await admin()
    const staff = await admin()
    await security.setup(staff.id, 'staff-password-long')
    const before = await State.findByOrFail('adminId', staff.id)
    await new Administration().updateStaff(owner.id, staff.id, { status: 'suspended' })
    const after = await State.findByOrFail('adminId', staff.id)
    assert.isAbove(after.version, before.version)
  }).skip(!enabled)
  test('private local mailbox delivery is repeat-safe and clears encrypted outbox payloads', async ({
    assert,
  }) => {
    const directory = await mkdtemp(join(tmpdir(), 'chinashop-mail-'))
    const previous = env.get('ACCOUNT_MAIL_DIRECTORY', 'storage/account-mail')
    env.set('ACCOUNT_MAIL_DIRECTORY', directory)
    try {
      const buyer = await user()
      await security.requestToken('customer', buyer.email!, 'password_reset')
      const expected = await message(buyer.email!)
      assert.equal(await new Mail().deliver(), 1)
      assert.equal(await new Mail().deliver(), 0)
      const files = await readdir(directory)
      assert.lengthOf(files, 1)
      const local = JSON.parse(await readFile(join(directory, files[0]), 'utf8')) as AccountMail
      assert.equal(local.token, expected.token)
      const event = await OutboxEvent.query().where('type', 'account.mail').firstOrFail()
      assert.deepEqual(event.payload, {})
    } finally {
      env.set('ACCOUNT_MAIL_DIRECTORY', previous)
      await rm(directory, { recursive: true, force: true })
    }
  }).skip(!enabled)
})

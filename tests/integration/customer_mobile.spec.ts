import { randomInt, randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import CustomerMobileService, {
  customerMobileEnabled,
} from '#modules/accounts/customer_mobile_service'
import AccountsService from '#modules/accounts/accounts_service'
import AccountSecurityService from '#modules/accounts/account_security_service'

const enabled = process.env.RUN_DB_TESTS === 'true' && customerMobileEnabled()
const isolated =
  env.get('DB_CONNECTION', 'sqlite') === 'pg'
    ? env.get('DB_DATABASE')?.endsWith('_test')
    : env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3')
if (enabled && (env.get('NODE_ENV') !== 'test' || !isolated))
  throw new Error('Customer mobile tests require an approved, isolated test database')

test('mobile signup, change and reset require one-time proof and keep sessions versioned', async ({
  assert,
}) => {
  const service = new CustomerMobileService()
  const accounts = new AccountsService()
  const security = new AccountSecurityService()
  const files: string[] = []
  async function proof(challengeId: string) {
    const path = app.makePath('storage/account-mail', 'sms', challengeId + '.json')
    files.push(path)
    const { code } = JSON.parse(await readFile(path, 'utf8')) as { code: string }
    return { challengeId, code }
  }

  await db.beginGlobalTransaction()
  try {
    const oldPhone = '+88017' + String(randomInt(10_000_000, 90_000_000))
    const newPhone = '+88018' + String(randomInt(10_000_000, 90_000_000))
    const signup = await proof(await service.start('signup', oldPhone))
    const details = { ...signup, phone: oldPhone, fullName: 'Buyer', password: 'first-password' }
    await assert.rejects(() => service.signup({ ...details, phone: newPhone }))
    const account = await service.signup(details)
    assert.isNull(account.email)
    assert.isNotNull(account.phoneVerifiedAt)
    const initialLogin = await accounts.loginCustomerByPhone(
      oldPhone,
      details.password,
      '127.0.0.1'
    )
    assert.equal(initialLogin.id, account.id)
    await assert.rejects(() => service.signup(details))

    const before = await security.loginState('customer', account.id)
    const change = await proof(await service.start('change', newPhone, account))
    await assert.rejects(() => service.change(account.id, change, 'wrong-password'))
    await account.refresh()
    assert.equal(account.phone, oldPhone)
    await service.change(account.id, change, details.password)
    const after = await security.loginState('customer', account.id)
    assert.equal(after.version, before.version + 1)

    const reset = await proof(await service.start('reset', newPhone))
    const password = 'updated-' + randomUUID()
    await service.reset(reset, password)
    await assert.rejects(() => service.reset(reset, 'another-password'))
    const resetLogin = await accounts.loginCustomerByPhone(newPhone, password, '127.0.0.1')
    assert.equal(resetLogin.id, account.id)
  } finally {
    await db.rollbackGlobalTransaction()
    await Promise.all(files.map((path) => unlink(path)))
  }
}).skip(!enabled)

import { test } from '@japa/runner'
import { base32, totp, matchingTotp, newMfaSecret } from '../../app/modules/accounts/totp.js'
import AccountSecurityService, {
  validSessionClaim,
} from '../../app/modules/accounts/account_security_service.js'
import AccountSecurityState from '#models/account_security_state'
import AccountActionToken from '#models/account_action_token'
import { passwordResetValidator, mfaChallengeValidator } from '#validators/account_security'
import { staffCreateValidator, staffUpdateValidator } from '#validators/administration'
import { retainedSearchTerm } from '../../app/modules/discovery/discovery_service.js'
import { productListValidator } from '#validators/catalog'

test('TOTP matches all RFC 6238 SHA-1 vectors and rejects replay/outside-window codes', ({
  assert,
}) => {
  const secret = base32(Buffer.from('12345678901234567890'))
  assert.equal(secret, 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
  for (const [seconds, expected] of [
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ] as const)
    assert.equal(totp(secret, Math.floor(seconds / 30), 8), expected)
  assert.equal(matchingTotp(secret, totp(secret, 1), 59000), 1)
  assert.isNull(matchingTotp(secret, totp(secret, 1), 59000, 1))
  assert.equal(matchingTotp(secret, totp(secret, 2), 59000), 2)
  assert.isNull(matchingTotp(secret, totp(secret, 3), 59000))
  assert.isNull(matchingTotp(secret, '12345', 59000))
  assert.match(newMfaSecret(), /^[A-Z2-7]{32}$/)
})
test('security claims require exact account/version and MFA and sensitive model fields stay private', ({
  assert,
}) => {
  assert.isTrue(validSessionClaim({ accountId: 1, version: 2, mfaVerified: true }, 1, 2, true))
  assert.isFalse(validSessionClaim({ accountId: 1, version: 1, mfaVerified: true }, 1, 2, true))
  assert.isFalse(validSessionClaim({ accountId: 2, version: 2, mfaVerified: true }, 1, 2, true))
  assert.isFalse(validSessionClaim({ accountId: 1, version: 2, mfaVerified: false }, 1, 2, true))
  assert.isFalse(validSessionClaim(null, 1, 0, false))
  const state = new AccountSecurityState()
  state.merge({
    mfaSecret: 'private',
    mfaPendingSecret: 'private',
    recoveryCodeHashes: ['private'],
    mfaCounter: 10,
  })
  const token = new AccountActionToken()
  token.merge({ tokenHash: 'private', email: 'private@example.invalid', version: 2 })
  assert.notInclude(JSON.stringify(state.serialize()), 'private')
  assert.notInclude(JSON.stringify(token.serialize()), 'private')
})
test('account security validators reject malformed factors and discard privileged fields', async ({
  assert,
}) => {
  const staff = await staffCreateValidator.validate({
    fullName: 'Staff',
    email: ' STAFF@example.com ',
    password: 'a-private-password',
    isSuperAdmin: true,
    status: 'active',
  })
  assert.equal(staff.email, 'staff@example.com')
  assert.notProperty(staff, 'isSuperAdmin')
  const update = await staffUpdateValidator.validate({
    params: { id: 1 },
    password: 'changed',
    email: 'another@example.com',
    mfaSecret: 'private',
  })
  assert.deepEqual(update, { params: { id: 1 } })
  await assert.rejects(() =>
    passwordResetValidator.validate({
      token: 'a'.repeat(64),
      password: 'private-password',
      passwordConfirmation: 'different',
    })
  )
  await assert.rejects(() => mfaChallengeValidator.validate({ code: '123' }))
  assert.deepEqual(await mfaChallengeValidator.validate({ code: '123456', adminId: 999 }), {
    code: '123456',
  })
})
test('unapproved account-security schema is gated without querying its tables', async ({
  assert,
}) => {
  const security = new AccountSecurityService()
  if (security.enabled()) return
  await assert.rejects(
    () => security.status(1),
    'Account security awaits approved schema activation'
  )
  await assert.rejects(
    () => security.requestToken('customer', 'nobody@example.invalid', 'password_reset'),
    'Account security awaits approved schema activation'
  )
})
test('search retention excludes obvious contact data and option filters accept one or multiple IDs', async ({
  assert,
}) => {
  assert.equal(retainedSearchTerm('  Blue   Shirt  '), 'blue shirt')
  for (const term of ['person@example.com', '01712345678', 'https://example.com'])
    assert.isNull(retainedSearchTerm(term))
  const single = await productListValidator.validate({
    attributeValueIds: '1',
    minRating: 4,
    onSale: true,
    sort: 'best_selling',
  })
  assert.deepEqual(single.attributeValueIds, [1])
  await assert.rejects(() => productListValidator.validate({ attributeValueIds: [1, 1] }))
  await assert.rejects(() => productListValidator.validate({ minRating: 6 }))
})

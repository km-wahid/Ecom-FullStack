import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import app from '@adonisjs/core/services/app'
import hash from '@adonisjs/core/services/hash'
import testUtils from '@adonisjs/core/services/test_utils'
import SessionMiddleware from '@adonisjs/session/session_middleware'
import InitializeAuthMiddleware from '@adonisjs/auth/initialize_auth_middleware'
import ShieldMiddleware from '@adonisjs/shield/shield_middleware'
import limiter from '@adonisjs/limiter/services/main'
import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import Admin from '#models/admin'
import AppException from '#exceptions/app_exception'
import AuthMiddleware from '#middleware/auth_middleware'
import AuthThrottleMiddleware from '#middleware/auth_throttle_middleware'
import AccountsService, {
  authRateKey,
  requireActive,
} from '../../app/modules/accounts/accounts_service.js'
import AccountsController from '../../app/modules/accounts/accounts_controller.js'
import PermissionsService from '../../app/modules/accounts/permissions_service.js'
import CustomerTransformer from '../../app/modules/accounts/customer_transformer.js'
import AdminTransformer from '../../app/modules/accounts/admin_transformer.js'
import {
  adminProfileValidator,
  signupValidator,
  profileValidator,
  loginValidator,
} from '#validators/user'

async function rejection(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (error) {
    if (error instanceof Error) return error as Error & { status: number }
    throw error
  }
  throw new Error('Expected rejection')
}

// Exercise real session/auth/Shield middleware in-process: no socket, schema or database.
async function request(
  action: (ctx: HttpContext) => Promise<void>,
  options: { sessionId?: string; method?: string; token?: string } = {}
) {
  const ctx = await testUtils.createHttpContext()
  ctx.request.request.method = options.method ?? 'GET'
  ctx.request.request.url = '/api/v1/auth/login'
  ctx.route = { pattern: '/api/v1/auth/login' } as HttpContext['route']
  if (options.sessionId) {
    ctx.request.request.headers.cookie = `adonis-session=${testUtils.cookies.sign('adonis-session', options.sessionId)}`
  }
  if (options.token) ctx.request.request.headers['x-csrf-token'] = options.token
  const sessions = await app.container.make(SessionMiddleware)
  await sessions.handle(ctx, () => new InitializeAuthMiddleware().handle(ctx, () => action(ctx)))
  return ctx
}

function customer() {
  const user = new User()
  user.merge({
    id: 11,
    email: 'customer@example.com',
    fullName: 'Customer',
    password: 'private-hash',
    status: 'active',
    deletedAt: null,
    phone: null,
  })
  user.save = async function () {
    return this
  }
  return user
}
function staff() {
  const admin = new Admin()
  admin.merge({
    id: 22,
    email: 'admin@example.com',
    fullName: 'Admin',
    password: 'private-hash',
    status: 'active',
    deletedAt: null,
    isSuperAdmin: false,
  })
  admin.save = async function () {
    return this
  }
  return admin
}

test.group('Accounts security without database writes', (group) => {
  group.setup(() => testUtils.boot())
  group.each.setup(() => limiter.clear(['memory']))

  test('staff profile accepts only a trimmed personal name', async ({ assert }) => {
    const input = await adminProfileValidator.validate({
      fullName: '  Samira Rahman  ',
      id: 2,
      isSuperAdmin: true,
      status: 'active',
      roleIds: [1],
    })
    assert.deepEqual(input, { fullName: 'Samira Rahman' })
    for (const fullName of [undefined, '   ', 'x'.repeat(121)]) {
      await assert.rejects(() => adminProfileValidator.validate({ fullName }))
    }
  })

  test('validators normalize email and discard privilege/profile ownership fields', async ({
    assert,
  }) => {
    const input = await signupValidator.validate({
      fullName: '  Test Customer ',
      email: ' TEST@example.com ',
      password: 'valid-password',
      passwordConfirmation: 'valid-password',
      status: 'active',
      isSuperAdmin: true,
      roles: ['owner'],
      phone: '+8801712345678',
    })
    assert.equal(input.email, 'test@example.com')
    assert.equal(input.fullName, 'Test Customer')
    assert.notProperty(input, 'isSuperAdmin')
    assert.notProperty(input, 'roles')
    assert.notProperty(input, 'status')
    assert.deepEqual(
      await profileValidator.validate({
        fullName: ' New Name ',
        email: 'attacker@example.com',
        id: 42,
        password: 'replace',
        status: 'active',
      }),
      { fullName: 'New Name' }
    )
    const normalized = await signupValidator.validate({ ...input, phone: '01712345678' })
    assert.equal(normalized.phone, '+8801712345678')
    await assert.rejects(() =>
      loginValidator.validate({ email: 'a@example.com', password: 'x'.repeat(129) })
    )
  })

  test('public data excludes credentials, status and internal timestamps', ({ assert }) => {
    const user = customer()
    const admin = staff()
    assert.notProperty(new CustomerTransformer(user).toObject(), 'password')
    assert.notProperty(new CustomerTransformer(user).toObject(), 'status')
    assert.notProperty(new AdminTransformer(admin, ['catalog.manage']).toObject(), 'password')
    const staffData = new AdminTransformer(admin, ['catalog.manage']).toObject()
    assert.deepEqual(staffData.permissions, ['catalog.manage'])
  })

  test('a newly created customer includes a null email verification timestamp', ({ assert }) => {
    const user = customer()
    assert.strictEqual(new CustomerTransformer(user).toObject().emailVerifiedAt, null)

    const verifiedAt = DateTime.utc()
    user.emailVerifiedAt = verifiedAt
    assert.strictEqual(new CustomerTransformer(user).toObject().emailVerifiedAt, verifiedAt)
  })

  test('status and soft deletion deny access with the same safe credentials error', ({
    assert,
  }) => {
    const user = customer()
    user.status = 'suspended'
    assert.throws(() => requireActive(user), 'Invalid credentials')
    user.status = 'active'
    user.deletedAt = DateTime.utc()
    assert.throws(() => requireActive(user), 'Invalid credentials')
    const admin = staff()
    admin.status = 'suspended'
    assert.throws(() => requireActive(admin), 'Invalid credentials')
  })

  test('failed credentials throttle separately by actor and never store raw email in keys', async ({
    assert,
  }) => {
    const original = User.verifyCredentials
    const originalAdmin = Admin.verifyCredentials
    const fail = async () => {
      throw Object.assign(new Error('internal details'), { code: 'E_INVALID_CREDENTIALS' })
    }
    User.verifyCredentials = fail as typeof User.verifyCredentials
    Admin.verifyCredentials = fail as typeof Admin.verifyCredentials
    try {
      const accounts = new AccountsService()
      for (let index = 0; index < 5; index++) {
        const error = await rejection(() =>
          accounts.loginCustomer('a@example.com', 'wrong', '127.0.0.1')
        )
        assert.instanceOf(error, AppException)
        assert.equal(error.status, 401)
        assert.equal(error.message, 'Invalid credentials')
      }
      const blocked = await rejection(() =>
        accounts.loginCustomer('a@example.com', 'wrong', '127.0.0.1')
      )
      assert.equal(blocked.status, 429)
      const adminError = await rejection(() =>
        accounts.loginAdmin('a@example.com', 'wrong', '127.0.0.1')
      )
      assert.equal(adminError.status, 401)
      assert.match(authRateKey('customer', 'a@example.com'), /^[a-f0-9]{64}$/)
      assert.notEqual(
        authRateKey('customer', 'a@example.com'),
        authRateKey('admin', 'a@example.com')
      )
    } finally {
      User.verifyCredentials = original
      Admin.verifyCredentials = originalAdmin
    }
  })

  test('staff auth finder hashes passwords and verifies unknown/wrong credentials safely', async ({
    assert,
  }) => {
    const admin = staff()
    const password = 'a-private-staff-password'
    admin.password = password
    await Admin.hashPassword(admin)
    assert.notEqual(admin.password, password)
    assert.isTrue(await hash.verify(admin.password, password))
    const original = Admin.findForAuth
    Admin.findForAuth = (async () => admin) as typeof Admin.findForAuth
    try {
      assert.equal(await Admin.verifyCredentials(admin.email, password), admin)
      const invalid = await rejection(() => Admin.verifyCredentials(admin.email, 'incorrect'))
      assert.equal((invalid as AppException).code, 'E_INVALID_CREDENTIALS')
      Admin.findForAuth = (async () => null) as typeof Admin.findForAuth
      const unknown = await rejection(() =>
        Admin.verifyCredentials('unknown@example.com', password)
      )
      assert.equal((unknown as AppException).code, 'E_INVALID_CREDENTIALS')
    } finally {
      Admin.findForAuth = original
    }
  })

  test('successful credentials clear failure counts and record login time', async ({ assert }) => {
    const original = User.verifyCredentials
    const user = customer()
    User.verifyCredentials = (async () => user) as typeof User.verifyCredentials
    try {
      const key = authRateKey('credentials', 'customer', user.email!, '127.0.0.1')
      const failures = limiter.use({ requests: 5, duration: '15 minutes' })
      await failures.consume(key, 4)
      assert.equal(
        await new AccountsService().loginCustomer(user.email!, 'valid', '127.0.0.1'),
        user
      )
      assert.isNotNull(user.lastLoginAt)
      assert.isNull(await failures.get(key))
      user.status = 'suspended'
      const error = await rejection(() =>
        new AccountsService().loginCustomer(user.email!, 'valid', '127.0.0.1')
      )
      assert.equal(error.status, 401)
    } finally {
      User.verifyCredentials = original
    }
  })

  test('IP throttle blocks the eleventh login and sixth signup', async ({ assert }) => {
    const ctx = await testUtils.createHttpContext()
    const throttle = new AuthThrottleMiddleware()
    for (const [action, count] of [
      ['login', 10],
      ['signup', 5],
    ] as const) {
      for (let index = 0; index < count; index++)
        await throttle.handle(ctx, async () => {}, { action })
      const error = await rejection(() => throttle.handle(ctx, async () => {}, { action }))
      assert.equal(error.status, 429)
    }
  })

  test('real session guards rotate IDs and logging out one preserves the other', async ({
    assert,
  }) => {
    const user = customer()
    const admin = staff()
    const first = await request(async (ctx) => {
      const anonymousId = ctx.session.sessionId
      await ctx.auth.use('customer').login(user)
      assert.notEqual(ctx.session.sessionId, anonymousId)
      await ctx.auth.use('admin').login(admin)
    })
    const loggedInId = first.session.sessionId
    const second = await request(
      async (ctx) => {
        assert.equal(ctx.session.get('auth_customer'), user.id)
        assert.equal(ctx.session.get('auth_admin'), admin.id)
        await new AccountsController().logout(ctx)
        assert.isUndefined(ctx.session.get('auth_customer'))
        assert.equal(ctx.session.get('auth_admin'), admin.id)
        assert.notEqual(ctx.session.sessionId, loggedInId)
      },
      { sessionId: loggedInId }
    )
    await request(
      async (ctx) => {
        assert.isUndefined(ctx.session.get('auth_customer'))
        assert.isUndefined(ctx.session.get('auth_admin'))
      },
      { sessionId: loggedInId }
    )
    await request(
      async (ctx) => {
        assert.equal(ctx.session.get('auth_admin'), admin.id)
        await new AccountsController().adminLogout(ctx)
        assert.isUndefined(ctx.session.get('auth_admin'))
        // Logout is idempotent.
        await new AccountsController().adminLogout(ctx)
      },
      { sessionId: second.session.sessionId }
    )
  })

  test('customer session never authenticates as staff and suspended sessions are cleared', async ({
    assert,
  }) => {
    const user = customer()
    const original = User.find
    User.find = (async () => user) as typeof User.find
    try {
      const first = await request(async (ctx) => {
        await ctx.auth.use('customer').login(user)
      })
      await request(
        async (ctx) => {
          const auth = new AuthMiddleware()
          await assert.rejects(() => auth.handle(ctx, async () => {}, { guard: 'admin' }))
          await auth.handle(ctx, async () => {}, { guard: 'customer' })
        },
        { sessionId: first.session.sessionId }
      )
      user.status = 'suspended'
      await request(
        async (ctx) => {
          const error = await rejection(() =>
            new AuthMiddleware().handle(ctx, async () => {}, { guard: 'customer' })
          )
          assert.equal(error.status, 401)
          assert.isUndefined(ctx.session.get('auth_customer'))
        },
        { sessionId: first.session.sessionId }
      )
    } finally {
      User.find = original
    }
  })

  test('real Shield accepts the session token and rejects missing, wrong and other-session tokens', async ({
    assert,
  }) => {
    const shield = await app.container.make(ShieldMiddleware)
    let token = ''
    const first = await request(async (ctx) => {
      await shield.handle(ctx, async () => {})
      const bootstrap = await new AccountsController().csrf(ctx)
      token = bootstrap.data.csrfToken
      assert.isString(token)
      assert.isNotEmpty(token)
    })
    await request(
      async (ctx) => {
        await shield.handle(ctx, async () => {})
      },
      { sessionId: first.session.sessionId, method: 'POST', token }
    )
    for (const supplied of [undefined, 'wrong-token']) {
      await request(
        async (ctx) => {
          const error = await rejection(() => shield.handle(ctx, async () => {}))
          assert.equal(error.status, 403)
        },
        { sessionId: first.session.sessionId, method: 'POST', token: supplied }
      )
    }
    await request(
      async (ctx) => {
        const error = await rejection(() => shield.handle(ctx, async () => {}))
        assert.equal(error.status, 403)
      },
      { method: 'DELETE', token }
    )
  })

  test('permission checks require grants, bypass only active superadmins', async ({ assert }) => {
    const permissions = new PermissionsService()
    permissions.keys = async () => ['catalog.manage']
    const admin = staff()
    await permissions.require(admin, 'catalog.manage')
    const error = await rejection(() => permissions.require(admin, 'order.manage'))
    assert.equal(error.status, 403)
    admin.isSuperAdmin = true
    await permissions.require(admin, 'order.manage')
    admin.status = 'suspended'
    const suspended = await rejection(() => permissions.require(admin, 'order.manage'))
    assert.equal(suspended.status, 401)
  })
})

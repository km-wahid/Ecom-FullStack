import { sessionRequest as call } from '../helpers/session_request.js'
import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import limiter from '@adonisjs/limiter/services/main'
import env from '#start/env'
import User from '#models/user'
import Admin from '#models/admin'
import Role from '#models/role'
import AuthMiddleware from '#middleware/auth_middleware'
import AccountsController from '../../app/modules/accounts/accounts_controller.js'
import AccountsService from '../../app/modules/accounts/accounts_service.js'
import PermissionsService from '../../app/modules/accounts/permissions_service.js'
import { seedAccess } from '../../database/seeders/access/access_seeder.js'

const enabled = process.env.RUN_DB_TESTS === 'true'
const isolated =
  env.get('DB_CONNECTION', 'sqlite') === 'pg'
    ? env.get('DB_DATABASE')?.endsWith('_test')
    : env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3')
if (enabled && (env.get('NODE_ENV') !== 'test' || !isolated)) {
  throw new Error(
    'Accounts integration requires an isolated *_test.sqlite3 file or *_test database'
  )
}

test.group('Accounts database integration without sockets', (group) => {
  group.setup(async () => {
    if (enabled) await testUtils.boot()
  })
  group.each.setup(async () => {
    if (!enabled) return
    await limiter.clear(['memory'])
    await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })

  test('controllers serialize safe responses and persist independent customer/admin sessions', async ({
    assert,
  }) => {
    const controller = new AccountsController()
    const auth = new AuthMiddleware()
    const suffix = randomUUID()
    const bootstrap = await call((ctx) => controller.csrf(ctx))
    const token = (bootstrap.response.getBody() as { data: { csrfToken: string } }).data.csrfToken
    const signup = await call((ctx) => controller.signup(ctx), {
      sessionId: bootstrap.session.sessionId,
      method: 'POST',
      token,
      body: {
        fullName: 'Customer',
        email: `${suffix}@customer.invalid`,
        password: 'private-password',
        passwordConfirmation: 'private-password',
        isSuperAdmin: true,
        roles: ['owner'],
      },
    })
    assert.equal(signup.response.getStatus(), 201)
    const body = signup.response.getBody() as { data: { user: { id: number; email: string } } }
    assert.notProperty(body.data.user, 'password')
    assert.notProperty(body.data.user, 'isSuperAdmin')
    assert.notEqual(signup.session.sessionId, bootstrap.session.sessionId)
    assert.isNull(await db.from('sessions').where('id', bootstrap.session.sessionId).first())
    assert.exists(await db.from('sessions').where('id', signup.session.sessionId).first())
    const user = await User.findOrFail(body.data.user.id)
    assert.isTrue(await hash.verify(user.password, 'private-password'))
    await db.transaction(seedAccess)
    const admin = await Admin.create({
      fullName: 'Staff',
      email: `${suffix}@staff.invalid`,
      password: 'staff-password',
      status: 'active',
      isSuperAdmin: false,
    })
    const role = await Role.findByOrFail('slug', 'catalog_manager')
    await db.table('admin_roles').insert({ admin_id: admin.id, role_id: role.id })
    const staffLogin = await call((ctx) => controller.adminLogin(ctx), {
      sessionId: signup.session.sessionId,
      method: 'POST',
      token,
      body: { email: admin.email, password: 'staff-password' },
    })
    const staffBody = staffLogin.response.getBody() as {
      data: { admin: { permissions: string[] } }
    }
    assert.includeMembers(staffBody.data.admin.permissions, [
      'product.create',
      'category.delete',
      'inventory.adjust',
    ])
    assert.notInclude(staffBody.data.admin.permissions, 'delivery_zone.update')
    assert.notProperty(staffBody.data.admin, 'password')
    await call(
      (ctx) => auth.handle(ctx, () => controller.updateAdminProfile(ctx), { guard: 'admin' }),
      {
        sessionId: staffLogin.session.sessionId,
        method: 'PATCH',
        token,
        body: { fullName: '  Updated Staff  ', id: admin.id + 1, isSuperAdmin: true },
      }
    )
    await admin.refresh()
    assert.equal(admin.fullName, 'Updated Staff')
    assert.isFalse(admin.isSuperAdmin)
    await user.refresh()
    assert.equal(user.fullName, 'Customer')
    const profile = await call(
      (ctx) => auth.handle(ctx, () => controller.profile(ctx), { guard: 'customer' }),
      { sessionId: staffLogin.session.sessionId }
    )
    assert.equal((profile.response.getBody() as typeof body).data.user.email, user.email)
    const logout = await call((ctx) => controller.logout(ctx), {
      sessionId: staffLogin.session.sessionId,
      method: 'DELETE',
      token,
    })
    assert.equal(logout.response.getStatus(), 204)
    assert.isNull(await db.from('sessions').where('id', staffLogin.session.sessionId).first())
    await call(
      async (ctx) => {
        assert.isFalse(await ctx.auth.use('customer').check())
        await auth.handle(ctx, () => controller.adminProfile(ctx), { guard: 'admin' })
      },
      { sessionId: logout.session.sessionId }
    )
  }).skip(!enabled)

  test('unique email, profile allowlists, role denial and suspended credentials use the real database', async ({
    assert,
  }) => {
    const accounts = new AccountsService()
    const input = {
      fullName: 'Customer',
      email: `${randomUUID()}@customer.invalid`,
      password: 'private-password',
    }
    const user = await accounts.signup(input)
    await assert.rejects(() => accounts.signup(input))
    await accounts.updateProfile(user, { fullName: 'New Name', phone: '+8801712345678' })
    await user.refresh()
    assert.equal(user.fullName, 'New Name')
    assert.equal(user.email, input.email)
    const loggedIn = await accounts.loginCustomer(user.email!, input.password, '127.0.0.1')
    assert.equal(loggedIn.id, user.id)
    assert.isNotNull(loggedIn.lastLoginAt)
    user.status = 'suspended'
    await user.save()
    await assert.rejects(
      () => accounts.loginCustomer(user.email!, input.password, '127.0.0.1'),
      'Invalid credentials'
    )
    const admin = await Admin.create({
      fullName: 'Limited',
      email: `${randomUUID()}@staff.invalid`,
      password: 'staff-password',
      status: 'active',
      isSuperAdmin: false,
    })
    await assert.rejects(
      () => new PermissionsService().require(admin, 'catalog.manage'),
      'This action is not permitted'
    )
  }).skip(!enabled)
})

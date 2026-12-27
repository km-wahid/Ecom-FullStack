import { randomUUID } from 'node:crypto'
import { test } from '@japa/runner'
import env from '#start/env'
import db from '@adonisjs/lucid/services/db'
import hash from '@adonisjs/core/services/hash'
import limiter from '@adonisjs/limiter/services/main'
import User from '#models/user'
import Admin from '#models/admin'
import Role from '#models/role'
import Permission from '#models/permission'

const enabled = process.env.RUN_DB_TESTS === 'true'
const isolated =
  env.get('DB_CONNECTION', 'sqlite') === 'pg'
    ? env.get('DB_DATABASE')?.endsWith('_test')
    : env.get('SQLITE_DATABASE_PATH')?.endsWith('_test.sqlite3')
if (enabled && (env.get('NODE_ENV') !== 'test' || !isolated)) {
  throw new Error(
    'Accounts tests require an isolated *_test.sqlite3 file or PostgreSQL *_test database'
  )
}

// Raw fetch keeps a real browser cookie jar; Japa's session plugin resets it per request.
function browser() {
  const cookies = new Map<string, string>()
  let csrfToken = ''
  return {
    async send(path: string, method = 'GET', body?: object) {
      const response = await fetch(`http://${env.get('HOST')}:${env.get('PORT')}/api/v1${path}`, {
        method,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Cookie': [...cookies].map(([key, value]) => `${key}=${value}`).join('; '),
          'X-CSRF-TOKEN': csrfToken,
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      for (const header of response.headers.getSetCookie()) {
        const pair = header.split(';')[0]
        const separator = pair.indexOf('=')
        cookies.set(pair.slice(0, separator), pair.slice(separator + 1))
      }
      const data = (response.status === 204 ? { data: {} } : await response.json()) as {
        data: {
          csrfToken: string
          user: { email: string; fullName: string }
          admin: { permissions: string[] }
        }
      }
      if (path === '/auth/csrf-token') csrfToken = data.data.csrfToken
      return { status: response.status, data }
    },
  }
}

test.group('Accounts API with an approved database', (group) => {
  group.each.setup(async () => {
    if (!enabled) return
    await limiter.clear(['memory'])
    await db.beginGlobalTransaction()
  })
  group.each.teardown(async () => {
    if (enabled) await db.rollbackGlobalTransaction()
  })

  test('signup, duplicate registration, profile allowlist and both logout directions', async ({
    assert,
  }) => {
    const suffix = randomUUID()
    const admin = await Admin.create({
      fullName: 'Staff',
      email: `${suffix}@staff.invalid`,
      password: 'staff-password',
      status: 'active',
      isSuperAdmin: false,
    })
    assert.isTrue(await hash.verify(admin.password, 'staff-password'))
    const role = await Role.create({ name: 'Test role', slug: suffix, isSystem: false })
    const permission = await Permission.create({ key: `test.${suffix}`, module: 'test' })
    await db.table('admin_roles').insert({ admin_id: admin.id, role_id: role.id })
    await db.table('role_permissions').insert({ role_id: role.id, permission_id: permission.id })
    const session = browser()
    async function step(path: string, method = 'GET', body?: object, expected = 200) {
      const reply = await session.send(path, method, body)
      assert.equal(reply.status, expected)
      return reply.data
    }
    await step('/auth/csrf-token')
    const payload = {
      fullName: 'Customer',
      email: `${suffix}@customer.invalid`,
      password: 'customer-password',
      passwordConfirmation: 'customer-password',
      isSuperAdmin: true,
      roles: ['owner'],
    }
    const created = await step('/auth/signup', 'POST', payload, 201)
    assert.notProperty(created.data.user, 'password')
    assert.notProperty(created.data, 'token')
    const user = await User.findByOrFail('email', payload.email)
    assert.isTrue(await hash.verify(user.password, payload.password))
    await step('/auth/signup', 'POST', payload, 409)
    await step('/admin/account/profile', 'GET', undefined, 401)
    const staff = await step('/admin/auth/login', 'POST', {
      email: admin.email,
      password: 'staff-password',
    })
    assert.deepEqual(staff.data.admin.permissions, [permission.key])
    const updated = await step('/account/profile', 'PATCH', {
      fullName: 'Updated',
      phone: '+8801712345678',
      email: 'attacker@example.com',
      status: 'active',
      roles: ['owner'],
    })
    assert.equal(updated.data.user.email, payload.email)
    assert.equal(updated.data.user.fullName, 'Updated')
    await step('/auth/session', 'DELETE', undefined, 204)
    await step('/account/profile', 'GET', undefined, 401)
    await step('/admin/account/profile')
    await step('/auth/login', 'POST', { email: payload.email, password: payload.password })
    await step('/admin/auth/session', 'DELETE', undefined, 204)
    await step('/account/profile')
    await step('/admin/account/profile', 'GET', undefined, 401)
    user.status = 'suspended'
    await user.save()
    await step('/account/profile', 'GET', undefined, 401)
    await step('/auth/login', 'POST', { email: user.email, password: payload.password }, 401)
    await step('/auth/session', 'DELETE', undefined, 204)
  }).skip(!enabled)

  test('wrong and unknown credentials share a generic error and failure limit has Retry-After', async ({
    client,
    assert,
  }) => {
    const suffix = randomUUID()
    const known = await User.create({
      fullName: 'Known',
      email: `${suffix}@known.invalid`,
      password: 'valid-password',
      status: 'active',
    })
    const wrong = await client
      .post('/api/v1/auth/login')
      .withCsrfToken()
      .json({ email: known.email, password: 'wrong-password' })
    wrong.assertStatus(401)
    const wrongBody = wrong.body() as unknown as { error: { code: string; message: string } }
    const email = `${suffix}@unknown.invalid`
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await client
        .post('/api/v1/auth/login')
        .withCsrfToken()
        .json({ email, password: 'wrong-password' })
      response.assertStatus(401)
      const body = response.body() as unknown as { error: { code: string; message: string } }
      assert.deepEqual(body.error, wrongBody.error)
    }
    const blocked = await client
      .post('/api/v1/auth/login')
      .withCsrfToken()
      .json({ email, password: 'wrong-password' })
    blocked.assertStatus(429)
    assert.isAbove(Number(blocked.headers()['retry-after']), 0)
  }).skip(!enabled)
})

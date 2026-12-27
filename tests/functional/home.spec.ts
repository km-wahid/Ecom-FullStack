import { test } from '@japa/runner'

test('home returns JSON', async ({ client }) => {
  const response = await client.get('/')

  response.assertStatus(200)
  response.assertBody({ hello: 'world' })
})

test('unknown routes retain a not-found status', async ({ client }) => {
  const response = await client.get('/not-a-store-endpoint')
  response.assertStatus(404)
})

test('existing protected routes require authentication', async ({ client }) => {
  const response = await client.get('/api/v1/account/profile')
  response.assertStatus(401)
})

test('admin profile requires the admin session', async ({ client }) => {
  const response = await client.get('/api/v1/admin/account/profile')
  response.assertStatus(401)
})

test('CSRF bootstrap is private and sets an HTTP-only session cookie', async ({
  client,
  assert,
}) => {
  const response = await client.get('/api/v1/auth/csrf-token')
  response.assertStatus(200)
  response.assertHeader('cache-control', 'no-store')
  const body = response.body() as { data: { csrfToken: string } }
  assert.isNotEmpty(body.data.csrfToken)
  const cookie = response.cookie('adonis-session')
  assert.isTrue(cookie?.httpOnly)
})

test('modifying account endpoints reject missing CSRF before reading credentials', async ({
  client,
}) => {
  for (const path of [
    '/api/v1/auth/login',
    '/api/v1/auth/signup',
    '/api/v1/admin/auth/login',
    '/api/v1/auth/mobile/challenges',
    '/api/v1/account/mobile/confirm',
    '/api/v1/account/orders/claim',
  ]) {
    const response = await client.post(path).json({ email: 'invalid', password: 'invalid' })
    response.assertStatus(403)
    response.assertBodyContains({ success: false, error: { code: 'E_BAD_CSRF_TOKEN' } })
  }
  const logout = await client.delete('/api/v1/auth/session')
  logout.assertStatus(403)
})

test('mobile and order claim writes require a customer session after CSRF', async ({ client }) => {
  for (const path of [
    '/api/v1/account/mobile/challenges',
    '/api/v1/account/mobile/confirm',
    '/api/v1/account/password/change',
    '/api/v1/account/orders/claim',
  ]) {
    const response = await client.post(path).withCsrfToken().json({})
    response.assertStatus(401)
  }
})

test('validation retains 422 after CSRF succeeds', async ({ client }) => {
  const response = await client
    .post('/api/v1/auth/signup')
    .withCsrfToken()
    .json({ fullName: '', email: 'invalid', password: '', passwordConfirmation: '' })
  response.assertStatus(422)
})

test('CORS does not reflect an arbitrary credentialed origin', async ({ client, assert }) => {
  const response = await client
    .get('/api/v1/auth/csrf-token')
    .header('Origin', 'https://untrusted.invalid')
  assert.isUndefined(response.headers()['access-control-allow-origin'])
})

test('old token logout endpoint is removed', async ({ client }) => {
  const response = await client.post('/api/v1/account/logout')
  response.assertStatus(404)
})

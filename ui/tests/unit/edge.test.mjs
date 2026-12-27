import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../../edge/worker.mjs'

test('edge API preserves CSRF, session cookies, and status while disabling shared caching', async (t) => {
  const body = JSON.stringify({ quantity: 1 })
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'https://api.example.test/api/v1/cart/items?include=product')
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'manual')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.headers.get('cookie'), 'adonis-session=example')
    assert.equal(options.headers.get('x-csrf-token'), 'test-token')
    assert.equal(options.headers.has('x-forwarded-host'), false)
    assert.equal(await new Response(options.body).text(), body)
    const headers = new Headers({ 'cache-control': 'public' })
    headers.append('set-cookie', 'session=example; HttpOnly; Secure')
    headers.append('set-cookie', 'cart=example; HttpOnly; Secure')
    return new Response('{}', { status: 201, headers })
  })
  const request = new Request('https://store.example.test/api/v1/cart/items?include=product', {
    method: 'POST',
    headers: {
      'cookie': 'adonis-session=example',
      'x-csrf-token': 'test-token',
      'x-forwarded-host': 'untrusted.example.test',
    },
    body,
  })
  const response = await worker.fetch(request, { API_ORIGIN: 'https://api.example.test' })
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(response.status, 201)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.getSetCookie().length, 2)
})

test('edge API rejects non-API paths and invalid origins without contacting upstream', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected fetch'))
  const badPath = new Request('https://store.example.test/api/unknown')
  const api = new Request('https://store.example.test/api/v1/categories')
  assert.equal((await worker.fetch(badPath, {})).status, 404)
  assert.equal((await worker.fetch(api, { API_ORIGIN: 'http://api.example.test' })).status, 503)
  assert.equal((await worker.fetch(api, { API_ORIGIN: 'https://store.example.test' })).status, 503)
  assert.equal(fetch.mock.callCount(), 0)
})

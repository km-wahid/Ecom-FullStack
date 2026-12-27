import { test } from '@japa/runner'

test('Adonis serves the React storefront, deep links, and fingerprinted assets', async ({
  client,
  assert,
}) => {
  const home = await client.get('/').header('Accept', 'text/html')
  home.assertStatus(200)
  assert.match(home.headers()['content-type'], /^text\/html/)
  assert.include(home.text(), '<div id="root"></div>')

  const shop = await client.get('/shop?sort=newest').header('Accept', 'text/html')
  shop.assertStatus(200)
  assert.equal(shop.text(), home.text())

  const script = home.text().match(/src="(\/storefront\.[a-f\d]{20}\.js)"/)?.[1]
  if (!script) throw new Error('Missing compiled storefront script')
  const asset = await client.get(script)
  asset.assertStatus(200)
  asset.assertHeader('cache-control', 'public, max-age=31536000, immutable')
})

test('browser navigation preserves API, Swagger, and missing asset responses', async ({
  client,
}) => {
  for (const path of [
    '/api/v1/unregistered',
    '/docs/unregistered',
    '/missing.0123456789abcdef0123.js',
  ]) {
    const response = await client.get(path).header('Accept', 'text/html')
    response.assertStatus(404)
  }
  const health = await client.get('/').header('Accept', 'application/json')
  health.assertBody({ hello: 'world' })
})

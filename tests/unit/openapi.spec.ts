import { readFile, stat } from 'node:fs/promises'
import { Script, runInNewContext } from 'node:vm'
import { test } from '@japa/runner'
import router from '@adonisjs/core/services/router'
import testUtils from '@adonisjs/core/services/test_utils'
import { signupValidator } from '#validators/user'
import { updateVariantValidator } from '#validators/catalog'
import { permissionForRoute } from '#modules/accounts/permission_catalog'
import { openapi } from '../../app/modules/documentation/openapi.js'
import { swaggerHtml, swaggerInitializer } from '../../app/modules/documentation/swagger_ui.js'
import DocumentationController from '../../app/modules/documentation/documentation_controller.js'
import DocumentationAccessMiddleware from '#middleware/documentation_access_middleware'
import { documentationAssetValidator } from '#validators/documentation'

test('OpenAPI covers exactly every registered API method/path and its guard/permissions', ({
  assert,
}) => {
  router.commit()
  const documented = new Set<string>()
  const identifiers = new Set<string>()
  for (const [path, operations] of Object.entries(openapi.paths)) {
    for (const [method, operation] of Object.entries(operations)) {
      documented.add(`${method.toUpperCase()} ${path}`)
      assert.isFalse(identifiers.has(operation.operationId), 'Duplicate operationId')
      identifiers.add(operation.operationId)
      assert.isNotEmpty(operation.summary)
      const names = [...path.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort()
      const parameters = operation.parameters?.filter((parameter) => parameter.in === 'path') ?? []
      assert.deepEqual(parameters.map((parameter) => parameter.name).sort(), names)
      assert.isTrue(parameters.every((parameter) => parameter.required))
      if (['post', 'put', 'patch', 'delete'].includes(method))
        assert.isTrue(
          operation.security.some(
            (requirement) =>
              'csrfToken' in requirement &&
              (!operation['x-auth-guard'] || 'sessionCookie' in requirement)
          )
        )
      if (operation.responses[204]) assert.notProperty(operation.responses[204], 'content')
    }
  }
  const registered = new Set<string>()
  for (const route of Object.values(router.toJSON()).flat()) {
    // The Swagger HTML page serves documentation rather than a business API operation.
    if (!route.pattern.startsWith('/api/v1/') || route.pattern === '/api/v1/docs') continue
    const path = route.pattern.replace(/:([a-zA-Z]+)/g, '{$1}')
    for (const method of route.methods.filter((value) => value !== 'HEAD' && value !== 'OPTIONS')) {
      registered.add(`${method} ${path}`)
      const operation =
        openapi.paths[path]?.[method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete']
      assert.exists(operation, `${method} ${path} needs Swagger documentation`)
      for (const middleware of route.middleware.all()) {
        if (typeof middleware === 'function' || !('name' in middleware)) continue
        const args = middleware.args as unknown as { guard?: string; permission?: string }
        if (middleware.name === 'auth') assert.equal(operation!['x-auth-guard'], args.guard)
        if (middleware.name === 'permission')
          assert.equal(
            operation!['x-permission'],
            args?.permission ?? permissionForRoute(method, route.pattern)
          )
      }
    }
  }
  assert.deepEqual([...documented].sort(), [...registered].sort())
})

test('staff grants distinguish resources and individual operations', ({ assert }) => {
  const paths = openapi.paths
  assert.equal(paths['/api/v1/admin/products']?.post?.['x-permission'], 'product.create')
  assert.equal(paths['/api/v1/admin/categories']?.post?.['x-permission'], 'category.create')
  assert.equal(paths['/api/v1/admin/products/{id}']?.delete?.['x-permission'], 'product.delete')
  assert.equal(
    paths['/api/v1/admin/delivery/zones/{id}']?.patch?.['x-permission'],
    'delivery_zone.update'
  )
  assert.equal(
    paths['/api/v1/admin/delivery/zones/{id}']?.delete?.['x-permission'],
    'delivery_zone.delete'
  )
})

test('exported OpenAPI stays current and every component reference resolves', async ({
  assert,
}) => {
  const artifact = JSON.parse(
    await readFile(new URL('../../docs/openapi.json', import.meta.url), 'utf8')
  )
  assert.deepEqual(artifact, JSON.parse(JSON.stringify(openapi)), 'Run npm run docs:generate')
  const names = new Set(Object.keys(openapi.components.schemas))
  function check(value: unknown) {
    if (!value || typeof value !== 'object') return
    if ('$ref' in value) {
      assert.isString(value.$ref)
      assert.isTrue(
        names.has(String(value.$ref).replace('#/components/schemas/', '')),
        `Broken ref ${value.$ref}`
      )
    }
    for (const child of Object.values(value)) check(child)
  }
  check(openapi)
  assert.equal(openapi.openapi, '3.1.0')
  assert.deepEqual(openapi.servers, [{ url: '/', description: 'This API origin' }])
})

test('request schemas come from Vine, exclude params and describe ISO sale dates', ({ assert }) => {
  const signup = openapi.components.schemas.SignupInput
  assert.deepEqual(signup.properties, signupValidator.toJSONSchema().properties)
  assert.deepEqual(signup.required, signupValidator.toJSONSchema().required)
  assert.isTrue(signup.additionalProperties)
  const variant = openapi.components.schemas.VariantUpdateInput
  assert.notProperty(variant.properties, 'params')
  assert.notInclude(variant.required ?? [], 'params')
  const runtimeDate = updateVariantValidator.toJSONSchema().properties!.saleStartsAt
  assert.deepEqual(variant.properties!.saleStartsAt, runtimeDate)
  assert.deepInclude(runtimeDate, { type: ['string', 'null'], format: 'date-time' })
  assert.notProperty(variant.properties, 'stockQty')
  const publicVariant = openapi.components.schemas.Variant
  assert.notProperty(publicVariant.properties, 'costPrice')
  assert.notProperty(publicVariant.properties, 'reservedQty')
  const price = publicVariant.properties!.currentPrice
  if (typeof price === 'boolean') throw new Error('Price schema must be an object')
  assert.isTrue(new RegExp(price.pattern!).test('12500'))
  assert.isFalse(new RegExp(price.pattern!).test('12.50'))
})

test('Swagger UI refreshes CSRF for writes, keeps browser cookies and blocks other origins', async ({
  assert,
}) => {
  new Script(swaggerInitializer)
  let loaded: (() => void) | undefined
  let options:
    | {
        requestInterceptor(request: {
          url: string
          method?: string
          credentials?: string
          headers?: Record<string, string>
        }): Promise<{ credentials: string; headers: Record<string, string> }>
        validatorUrl: unknown
        persistAuthorization: boolean
        withCredentials: boolean
      }
    | undefined
  let calls = 0
  const sandbox = {
    URL,
    window: {
      location: { origin: 'http://localhost:3333' },
      addEventListener: (_name: string, callback: () => void) => {
        loaded = callback
      },
    },
    document: { getElementById: () => ({ textContent: '' }) },
    fetch: async (path: string, init: { credentials: string }) => {
      assert.equal(path, '/api/v1/auth/csrf-token')
      assert.equal(init.credentials, 'same-origin')
      calls++
      return { ok: true, json: async () => ({ data: { csrfToken: `token-${calls}` } }) }
    },
    SwaggerUIBundle: (config: NonNullable<typeof options>) => {
      options = config
      return { preauthorizeApiKey: () => {} }
    },
  }
  runInNewContext(swaggerInitializer, sandbox)
  loaded!()
  assert.isNull(options!.validatorUrl)
  assert.isFalse(options!.persistAuthorization)
  assert.isTrue(options!.withCredentials)
  const first = await options!.requestInterceptor({ url: '/api/v1/auth/login', method: 'POST' })
  assert.equal(first.credentials, 'same-origin')
  assert.equal(first.headers['X-CSRF-TOKEN'], 'token-1')
  const second = await options!.requestInterceptor({
    url: '/api/v1/account/profile',
    method: 'PATCH',
  })
  assert.equal(second.headers['X-CSRF-TOKEN'], 'token-2')
  await options!.requestInterceptor({ url: '/api/v1/products', method: 'GET' })
  assert.equal(calls, 2)
  await assert.rejects(() =>
    options!.requestInterceptor({ url: 'https://untrusted.invalid/steal', method: 'POST' })
  )
  assert.equal(calls, 2)
  assert.notInclude(swaggerHtml, 'https://')
  assert.notInclude(swaggerInitializer, 'localStorage')
})

test('documentation access can be disabled and production access requires the admin guard', async ({
  assert,
}) => {
  await testUtils.boot()
  const ctx = await testUtils.createHttpContext()
  await assert.rejects(
    () =>
      new DocumentationAccessMiddleware({ enabled: false, requireAdmin: false }).handle(
        ctx,
        async () => {}
      ),
    'Resource not found'
  )
  let selected = ''
  ctx.auth = {
    use: (guard: string) => {
      selected = guard
      return {
        authenticate: async () => {
          throw new Error('Admin authentication required')
        },
      }
    },
  } as unknown as typeof ctx.auth
  await assert.rejects(
    () =>
      new DocumentationAccessMiddleware({ enabled: true, requireAdmin: true }).handle(
        ctx,
        async () => {}
      ),
    'Admin authentication required'
  )
  assert.equal(selected, 'admin')
  let reached = false
  await new DocumentationAccessMiddleware({ enabled: true, requireAdmin: false }).handle(
    ctx,
    async () => {
      reached = true
    }
  )
  assert.isTrue(reached)
  const response = await new DocumentationController().spec()
  assert.equal(response.openapi, '3.1.0')
  await assert.rejects(() =>
    documentationAssetValidator.validate({ params: { file: '../../.env' } })
  )
})

test('Swagger HTML and installed local assets are available at both documentation routes', async ({
  assert,
}) => {
  await testUtils.boot()
  const controller = new DocumentationController()
  const ctx = await testUtils.createHttpContext()
  await controller.index(ctx)
  assert.include(ctx.response.getHeader('content-type'), 'text/html')
  assert.include(ctx.response.getBody(), '<div id="swagger-ui"></div>')
  assert.include(ctx.response.getBody(), '/docs/assets/swagger-ui-bundle.js')
  assert.include(ctx.response.getHeader('content-security-policy'), "script-src 'self'")
  for (const file of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
    const path = import.meta.resolve(`swagger-ui-dist/${file}`)
    const info = await stat(new URL(path))
    assert.isAbove(info.size, 1000)
    const asset = await testUtils.createHttpContext()
    asset.params = { file }
    await controller.asset(asset)
    assert.exists(asset.response.lazyBody.fileToStream)
    const body = await readFile(new URL(path), 'utf8')
    if (file.endsWith('.js')) new Script(body)
  }
  router.commit()
  for (const path of ['/docs', '/api/v1/docs']) {
    const route = Object.values(router.toJSON())
      .flat()
      .find((item) => item.pattern === path)
    assert.exists(route, `${path} must be registered`)
    assert.isTrue(
      [...route!.middleware.all()].some(
        (middleware) =>
          typeof middleware !== 'function' &&
          'name' in middleware &&
          middleware.name === 'documentation'
      )
    )
  }
})

import AccountSecurityMiddleware from '#middleware/account_security_middleware'
import { configProvider } from '@adonisjs/core'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import emitter from '@adonisjs/core/services/emitter'
import type { HttpContext } from '@adonisjs/core/http'
import SessionMiddleware from '@adonisjs/session/session_middleware'
import type { SessionConfig, SessionStoreFactory } from '@adonisjs/session/types'
import InitializeAuthMiddleware from '@adonisjs/auth/initialize_auth_middleware'
import ShieldMiddleware from '@adonisjs/shield/shield_middleware'
import sessionConfig from '#config/session'

// Real controllers/models and database session persistence, without a listening socket.
export async function sessionRequest(
  action: (ctx: HttpContext) => Promise<unknown>,
  options: {
    headers?: Record<string, string>
    cookies?: Record<string, string>
    sessionId?: string
    method?: string
    token?: string
    body?: Record<string, unknown>
    params?: Record<string, string | number>
    url?: string
  } = {}
) {
  const ctx = await testUtils.createHttpContext()
  ctx.request.request.method = options.method ?? 'GET'
  ctx.request.request.url = options.url ?? '/api/v1/auth/login'
  ctx.params = options.params ?? {}
  ctx.route = { pattern: '/api/v1/auth/login' } as HttpContext['route']
  ctx.request.request.headers.accept = 'application/json'
  if (options.sessionId) {
    ctx.request.request.headers.cookie = `adonis-session=${testUtils.cookies.sign('adonis-session', options.sessionId)}`
  }
  if (options.cookies) {
    const values = Object.entries(options.cookies).map(
      ([key, value]) => `${key}=${testUtils.cookies.sign(key, value)}`
    )
    ctx.request.request.headers.cookie = [ctx.request.request.headers.cookie, ...values]
      .filter(Boolean)
      .join('; ')
  }
  if (options.headers) Object.assign(ctx.request.request.headers, options.headers)
  if (options.token) ctx.request.request.headers['x-csrf-token'] = options.token
  if (options.body) ctx.request.updateBody(options.body)
  const config = await configProvider.resolve<
    SessionConfig & { stores: Record<string, SessionStoreFactory> }
  >(app, sessionConfig)
  if (!config) throw new Error('Missing session configuration')
  const sessions = new SessionMiddleware({ ...config, store: 'database' }, emitter)
  const shield = await app.container.make(ShieldMiddleware)
  await sessions.handle(ctx, () =>
    shield.handle(ctx, () =>
      new InitializeAuthMiddleware().handle(ctx, () =>
        new AccountSecurityMiddleware().handle(ctx, async () => {
          const result = await action(ctx)
          if (result !== undefined) ctx.response.send(result)
        })
      )
    )
  )
  return ctx
}

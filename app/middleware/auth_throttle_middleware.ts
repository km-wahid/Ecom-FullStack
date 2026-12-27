import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import limiter from '@adonisjs/limiter/services/main'
import { authRateKey } from '../modules/accounts/accounts_service.js'

export default class AuthThrottleMiddleware {
  async handle(
    { request }: HttpContext,
    next: NextFn,
    options: { action: 'login' | 'signup' | 'security' }
  ) {
    const throttle = limiter.use(
      options.action === 'signup'
        ? { requests: 5, duration: '1 hour' }
        : { requests: 10, duration: '1 minute' }
    )
    await throttle.consume(authRateKey(options.action, request.ip()))
    return next()
  }
}

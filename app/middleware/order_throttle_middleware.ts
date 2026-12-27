import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import limiter from '@adonisjs/limiter/services/main'
import { authRateKey } from '../modules/accounts/accounts_service.js'
export default class OrderThrottleMiddleware {
  async handle({ request }: HttpContext, next: NextFn, options: { action: 'create' | 'access' }) {
    const throttle = limiter.use({
      requests: options.action === 'create' ? 10 : 30,
      duration: '1 minute',
    })
    await throttle.consume(authRateKey('orders', options.action, request.ip()))
    return next()
  }
}

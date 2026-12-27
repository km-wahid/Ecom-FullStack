import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import limiter from '@adonisjs/limiter/services/main'
import { authRateKey } from '../modules/accounts/accounts_service.js'

export default class CheckoutThrottleMiddleware {
  async handle({ request }: HttpContext, next: NextFn) {
    const throttle = limiter.use({ requests: 60, duration: '1 minute' })
    await throttle.consume(authRateKey('checkout-quote', request.ip()))
    return next()
  }
}

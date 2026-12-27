import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import limiter from '@adonisjs/limiter/services/main'
import { authRateKey } from '../modules/accounts/accounts_service.js'
const limits = { ticket: 3, message: 20, review: 10, search: 30 }
export default class EngagementThrottleMiddleware {
  async handle({ request }: HttpContext, next: NextFn, options: { action: keyof typeof limits }) {
    await limiter
      .use({ requests: limits[options.action], duration: '1 minute' })
      .consume(authRateKey('engagement', options.action, request.ip()))
    return next()
  }
}

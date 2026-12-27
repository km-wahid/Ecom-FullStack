import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import AppException from '#exceptions/app_exception'
import { requireActive } from '../modules/accounts/accounts_service.js'

export default class AuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn, options: { guard: 'customer' | 'admin' }) {
    const guard = ctx.auth.use(options.guard)
    await guard.authenticate()
    try {
      requireActive(guard.getUserOrFail())
    } catch (error) {
      if (error instanceof AppException) {
        await guard.logout()
        ctx.session.regenerate()
      }
      throw error
    }
    return next()
  }
}

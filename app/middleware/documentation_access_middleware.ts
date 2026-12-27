import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import documentationConfig from '#config/documentation'
import AppException from '#exceptions/app_exception'
import AuthMiddleware from './auth_middleware.js'

export default class DocumentationAccessMiddleware {
  constructor(private options = documentationConfig) {}

  async handle(ctx: HttpContext, next: NextFn) {
    ctx.response.header('Cache-Control', 'no-store')
    if (!this.options.enabled) throw new AppException('NOT_FOUND', 'Resource not found', 404)
    if (this.options.requireAdmin) return new AuthMiddleware().handle(ctx, next, { guard: 'admin' })
    return next()
  }
}

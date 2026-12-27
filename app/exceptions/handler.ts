import AppException from '#exceptions/app_exception'
import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { errors as shieldErrors } from '@adonisjs/shield'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (
      error instanceof shieldErrors.E_BAD_CSRF_TOKEN &&
      ctx.request.url().startsWith('/api/v1/')
    ) {
      return ctx.response.status(error.status).send({
        success: false,
        error: { code: error.code, message: error.message },
      })
    }
    if (error instanceof AppException) {
      return ctx.response.status(error.status).send({
        success: false,
        error: { code: error.code, message: error.message },
      })
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      ['23505', '23503', 'SQLITE_CONSTRAINT_UNIQUE', 'SQLITE_CONSTRAINT_FOREIGNKEY'].includes(
        String(error.code)
      )
    ) {
      return ctx.response.status(409).send({
        success: false,
        error: {
          code: 'RESOURCE_CONFLICT',
          message: 'This record conflicts with an existing record',
        },
      })
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      ['SQLITE_BUSY', 'SQLITE_BUSY_SNAPSHOT'].includes(String(error.code))
    ) {
      ctx.response.header('Retry-After', '1')
      return ctx.response.status(503).send({
        success: false,
        error: {
          code: 'DATABASE_BUSY',
          message: 'Please retry this request with the same operation key',
        },
      })
    }
    const httpError = this.toHttpError(error)
    if (httpError.status >= 500 && app.inProduction) {
      return ctx.response.status(httpError.status).send({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
      })
    }
    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    if (error instanceof AppException) return
    if (app.inProduction) {
      const httpError = this.toHttpError(error)
      if (httpError.status >= 500) {
        // Driver errors can contain bound personal data; log safe diagnostic fields only.
        ctx.logger.error({ code: httpError.code, status: httpError.status }, 'Request failed')
      }
      return
    }
    return super.report(error, ctx)
  }
}

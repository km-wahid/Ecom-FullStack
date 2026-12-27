import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import AccountSecurityService from '../modules/accounts/account_security_service.js'
export default class AccountSecurityMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const security = new AccountSecurityService()
    if (app.inProduction && !security.enabled()) {
      const admin = ctx.auth.use('admin')
      if (await admin.check()) {
        await admin.logout()
        ctx.session.forget('security.admin')
      }
    }
    if (security.enabled()) {
      for (const kind of ['customer', 'admin'] as const) {
        const guard = ctx.auth.use(kind)
        if (
          (await guard.check()) &&
          !(await security.sessionValid(
            kind,
            guard.getUserOrFail().id,
            ctx.session.get(`security.${kind}`)
          ))
        ) {
          await guard.logout()
          ctx.session.forget(`security.${kind}`)
        }
      }
    }
    return next()
  }
}

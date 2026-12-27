import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/account_security'
import AccountSecurityService from './account_security_service.js'
import PermissionsService from './permissions_service.js'
import AdminTransformer from './admin_transformer.js'
import AppException from '#exceptions/app_exception'
const acknowledgement = {
  data: { message: 'If this account is eligible, instructions will be sent' },
}
export default class SecurityController {
  private security = new AccountSecurityService()
  async forgot({ request, response }: HttpContext) {
    const { email } = await request.validateUsing(validators.recoveryRequestValidator)
    await this.security.requestToken('customer', email, 'password_reset')
    return response.accepted(acknowledgement)
  }
  async adminForgot({ request, response }: HttpContext) {
    const { email } = await request.validateUsing(validators.recoveryRequestValidator)
    await this.security.requestToken('admin', email, 'password_reset')
    return response.accepted(acknowledgement)
  }
  async reset({ request, response }: HttpContext) {
    const { token, password } = await request.validateUsing(validators.passwordResetValidator)
    await this.security.consumeToken('customer', 'password_reset', token, password)
    return response.noContent()
  }
  async adminReset({ request, response }: HttpContext) {
    const { token, password } = await request.validateUsing(validators.adminPasswordResetValidator)
    await this.security.consumeToken('admin', 'password_reset', token, password)
    return response.noContent()
  }
  async sendVerification({ auth, response }: HttpContext) {
    const user = auth.use('customer').getUserOrFail()
    if (!user.email) throw new AppException('EMAIL_REQUIRED', 'This account has no email', 422)
    await this.security.requestToken('customer', user.email, 'email_verification')
    return response.accepted(acknowledgement)
  }
  async verify({ request, response }: HttpContext) {
    const { token } = await request.validateUsing(validators.verificationTokenValidator)
    await this.security.consumeToken('customer', 'email_verification', token)
    return response.noContent()
  }
  async status({ auth }: HttpContext) {
    return { data: { mfa: await this.security.status(auth.use('admin').getUserOrFail().id) } }
  }
  async setup({ request, auth }: HttpContext) {
    const { password } = await request.validateUsing(validators.mfaSetupValidator)
    return {
      data: { setup: await this.security.setup(auth.use('admin').getUserOrFail().id, password) },
    }
  }
  async confirm({ request, auth, session }: HttpContext) {
    const { password, code } = await request.validateUsing(validators.mfaConfirmValidator)
    const id = auth.use('admin').getUserOrFail().id
    const result = await this.security.confirm(id, password, code)
    session.regenerate()
    session.put('security.admin', { accountId: id, version: result.version, mfaVerified: true })
    return { data: { recoveryCodes: result.recoveryCodes } }
  }
  async challenge({ request, session, auth, serialize }: HttpContext) {
    const { code } = await request.validateUsing(validators.mfaChallengeValidator)
    this.security.requireEnabled()
    const pending = session.get('pendingAdminMfa') as
      { adminId?: number; version?: number; expiresAt?: number } | undefined
    if (
      !pending ||
      typeof pending.adminId !== 'number' ||
      typeof pending.version !== 'number' ||
      typeof pending.expiresAt !== 'number' ||
      pending.expiresAt <= Date.now()
    )
      throw new AppException('MFA_CHALLENGE_EXPIRED', 'Sign in again', 401)
    const result = await this.security.challenge(pending.adminId, pending.version, code)
    session.forget('pendingAdminMfa')
    await auth.use('admin').login(result.admin)
    session.put('security.admin', {
      accountId: result.admin.id,
      version: result.version,
      mfaVerified: true,
    })
    return serialize({
      admin: AdminTransformer.transform(
        result.admin,
        await new PermissionsService().keys(result.admin)
      ),
    })
  }
  async disable(ctx: HttpContext) {
    const { password, code } = await ctx.request.validateUsing(validators.mfaCredentialValidator)
    const id = ctx.auth.use('admin').getUserOrFail().id
    const result = await this.security.changeMfa(id, password, code, true)
    ctx.session.regenerate()
    ctx.session.put('security.admin', {
      accountId: id,
      version: result.version,
      mfaVerified: false,
    })
    return ctx.response.noContent()
  }
  async recoveryCodes({ request, auth, session }: HttpContext) {
    const { password, code } = await request.validateUsing(validators.mfaCredentialValidator)
    const id = auth.use('admin').getUserOrFail().id
    const result = await this.security.changeMfa(id, password, code, false)
    session.regenerate()
    session.put('security.admin', { accountId: id, version: result.version, mfaVerified: true })
    return { data: { recoveryCodes: result.recoveryCodes } }
  }
}

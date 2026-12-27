import AccountSecurityService from './account_security_service.js'
import CartService from '../shopping/cart_service.js'
import { guestCartCookie, guestCartToken } from '../shopping/cart_identity.js'
import type { HttpContext } from '@adonisjs/core/http'
import {
  signupValidator,
  loginValidator,
  customerLoginValidator,
  profileValidator,
  adminProfileValidator,
} from '#validators/user'
import AccountsService from './accounts_service.js'
import PermissionsService from './permissions_service.js'
import CustomerMobileService, { customerMobileEnabled } from './customer_mobile_service.js'
import AppException from '#exceptions/app_exception'
import CustomerTransformer from './customer_transformer.js'
import AdminTransformer from './admin_transformer.js'

export default class AccountsController {
  private accounts = new AccountsService()
  private security = new AccountSecurityService()
  private permissions = new PermissionsService()

  async csrf({ request }: HttpContext) {
    return { data: { csrfToken: request.csrfToken } }
  }

  async signup({ request, auth, response, serialize, session }: HttpContext) {
    const input = await request.validateUsing(signupValidator)
    let user
    if (customerMobileEnabled()) {
      const { phone, challengeId, code } = input
      if (!phone || !challengeId || !code)
        throw new AppException('PHONE_VERIFICATION_REQUIRED', 'Verify your mobile number', 422)
      user = await new CustomerMobileService().signup({ ...input, phone, challengeId, code })
    } else {
      if (!input.email) throw new AppException('EMAIL_REQUIRED', 'Enter your email', 422)
      user = await this.accounts.signup({ ...input, email: input.email })
    }
    const security = await this.security.verifiedLoginState('customer', user)
    const token = guestCartToken(request)
    const cartMergeAdjustments = token ? await new CartService().merge(user.id, token) : []
    response.clearCookie(guestCartCookie)
    await auth.use('customer').login(user)
    if (this.security.enabled())
      session.put('security.customer', {
        accountId: user.id,
        version: security.version,
        mfaVerified: false,
      })
    return response.created(
      await serialize({ user: CustomerTransformer.transform(user), cartMergeAdjustments })
    )
  }

  async login({ request, auth, response, serialize, session }: HttpContext) {
    const { email, phone, password } = await request.validateUsing(customerLoginValidator)
    if (Boolean(email) === Boolean(phone) || (phone && !customerMobileEnabled()))
      throw new AppException('INVALID_CREDENTIALS', 'Enter your sign-in details', 422)
    const user = phone
      ? await this.accounts.loginCustomerByPhone(phone, password, request.ip())
      : await this.accounts.loginCustomer(email!, password, request.ip(), customerMobileEnabled())
    const security = await this.security.verifiedLoginState('customer', user)
    const token = guestCartToken(request)
    const cartMergeAdjustments = token ? await new CartService().merge(user.id, token) : []
    response.clearCookie(guestCartCookie)
    await auth.use('customer').login(user)
    if (this.security.enabled())
      session.put('security.customer', {
        accountId: user.id,
        version: security.version,
        mfaVerified: false,
      })
    return serialize({ user: CustomerTransformer.transform(user), cartMergeAdjustments })
  }

  async logout({ auth, session, response }: HttpContext) {
    await auth.use('customer').logout()
    session.forget('security.customer')
    session.regenerate()
    return response.noContent()
  }

  async profile({ auth, serialize }: HttpContext) {
    return serialize({ user: CustomerTransformer.transform(auth.use('customer').getUserOrFail()) })
  }

  async updateProfile({ request, auth, serialize }: HttpContext) {
    const input = await request.validateUsing(profileValidator)
    const account = auth.use('customer').getUserOrFail()
    if ((customerMobileEnabled() || account.phoneVerifiedAt) && input.phone !== undefined)
      throw new AppException('PHONE_VERIFICATION_REQUIRED', 'Use Change mobile number', 422)
    const user = await this.accounts.updateProfile(account, input)
    return serialize({ user: CustomerTransformer.transform(user) })
  }

  async adminLogin({ request, auth, serialize, session, response }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const admin = await this.accounts.loginAdmin(email, password, request.ip())
    const security = await this.security.verifiedLoginState('admin', admin)
    session.forget('pendingAdminMfa')
    if (security.mfaEnabled) {
      await auth.use('admin').logout()
      session.regenerate()
      session.put('pendingAdminMfa', {
        adminId: admin.id,
        version: security.version,
        expiresAt: Date.now() + 5 * 60 * 1000,
      })
      return response.accepted({ data: { mfaRequired: true } })
    }
    const permissions = await this.permissions.keys(admin)
    await auth.use('admin').login(admin)
    if (this.security.enabled())
      session.put('security.admin', {
        accountId: admin.id,
        version: security.version,
        mfaVerified: false,
      })
    return serialize({ admin: AdminTransformer.transform(admin, permissions) })
  }

  async adminLogout({ auth, session, response }: HttpContext) {
    await auth.use('admin').logout()
    session.forget('security.admin')
    session.forget('pendingAdminMfa')
    session.regenerate()
    return response.noContent()
  }

  async updateAdminProfile(ctx: HttpContext) {
    const { fullName } = await ctx.request.validateUsing(adminProfileValidator)
    await this.accounts.updateAdminName(ctx.auth.use('admin').getUserOrFail(), fullName)
    return this.adminProfile(ctx)
  }

  async adminProfile({ auth, serialize }: HttpContext) {
    const admin = auth.use('admin').getUserOrFail()
    return serialize({
      admin: AdminTransformer.transform(admin, await this.permissions.keys(admin)),
    })
  }
}

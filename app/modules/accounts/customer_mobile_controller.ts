import app from '@adonisjs/core/services/app'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/customer_mobile'
import AccountSecurityService from './account_security_service.js'
import CustomerMobileService, { customerMobileEnabled } from './customer_mobile_service.js'

export default class CustomerMobileController {
  private mobile = new CustomerMobileService()

  options() {
    return {
      data: {
        mobileEnabled: customerMobileEnabled(),
        securityEnabled: new AccountSecurityService().enabled(),
        emailRecoveryEnabled:
          new AccountSecurityService().enabled() &&
          !app.inProduction &&
          env.get('ACCOUNT_MAIL_DRIVER', 'local') === 'local',
      },
    }
  }

  async start({ request, response }: HttpContext) {
    const { phone, purpose } = await request.validateUsing(validators.startPublicPhoneValidator)
    return response.accepted({ data: { challengeId: await this.mobile.start(purpose, phone) } })
  }

  async startChange({ request, auth, response }: HttpContext) {
    const { phone } = await request.validateUsing(validators.startPhoneChangeValidator)
    const user = auth.use('customer').getUserOrFail()
    return response.accepted({
      data: { challengeId: await this.mobile.start('change', phone, user) },
    })
  }

  async confirmChange({ request, auth, session, response }: HttpContext) {
    const input = await request.validateUsing(validators.confirmPhoneChangeValidator)
    const guard = auth.use('customer')
    await this.mobile.change(guard.getUserOrFail().id, input, input.currentPassword)
    await guard.logout()
    session.forget('security.customer')
    session.regenerate()
    return response.noContent()
  }

  async reset({ request, response }: HttpContext) {
    const input = await request.validateUsing(validators.phonePasswordResetValidator)
    await this.mobile.reset(input, input.password)
    return response.noContent()
  }

  async changePassword({ request, auth, session, response }: HttpContext) {
    const input = await request.validateUsing(validators.customerPasswordChangeValidator)
    const guard = auth.use('customer')
    const user = guard.getUserOrFail()
    await new AccountSecurityService().changeCustomerPassword(
      user.id,
      input.currentPassword,
      input.password
    )
    await guard.logout()
    session.forget('security.customer')
    session.regenerate()
    return response.noContent()
  }
}

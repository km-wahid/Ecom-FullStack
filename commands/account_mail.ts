import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
export default class AccountMail extends BaseCommand {
  static commandName = 'account:deliver-mail'
  static description =
    'Deliver up to 100 encrypted account outbox messages to the private development mailbox'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: AccountMailService } =
      await import('../app/modules/accounts/account_mail_service.js')
    this.logger.success(
      `Delivered ${await new AccountMailService().deliver()} local account messages`
    )
  }
}

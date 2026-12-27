import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import PrivacyService from '../app/modules/privacy/privacy_service.js'

export default class PrivacyAnonymize extends BaseCommand {
  static commandName = 'privacy:anonymize'
  static description =
    'Preview retained-order anonymization; --apply requires approved retention policy'
  static options: CommandOptions = { startApp: true }

  @flags.string({ description: 'Required as-of timestamp (ISO 8601)' })
  declare asOf: string

  @flags.boolean({ description: 'Apply eligible changes; default is preview only' })
  declare apply: boolean

  async run() {
    if (!this.asOf) {
      this.logger.error('Supply --as-of with an explicit date')
      this.exitCode = 1
      return
    }
    const result = await new PrivacyService().anonymize(new Date(this.asOf), this.apply)
    this.logger.info(JSON.stringify(result))
    if (result.blocked)
      this.logger.warning(
        'Some orders require payment, return or private-storage resolution before anonymization'
      )
  }
}

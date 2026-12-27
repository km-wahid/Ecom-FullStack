import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import InventoryService from '../app/modules/inventory/inventory_service.js'

export default class InventoryExpire extends BaseCommand {
  static commandName = 'inventory:expire'
  static description = 'Release expired order stock reservations (does not run migrations)'
  static options: CommandOptions = { startApp: true }

  async run() {
    const count = await new InventoryService().expire()
    this.logger.info(`Expired ${count} orders; run every minute to sweep subsequent batches`)
  }
}

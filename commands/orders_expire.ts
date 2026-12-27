import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
export default class OrdersExpire extends BaseCommand {
  static commandName = 'orders:expire'
  static description =
    'Cancel up to 100 expired unconfirmed orders and release their remaining holds'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: InventoryService } =
      await import('../app/modules/inventory/inventory_service.js')
    this.logger.success(`Expired ${await new InventoryService().expire(100)} orders`)
  }
}

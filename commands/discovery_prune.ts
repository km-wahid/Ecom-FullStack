import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { DateTime } from 'luxon'
export default class DiscoveryPrune extends BaseCommand {
  static commandName = 'discovery:prune-searches'
  static description = 'Delete consented search metrics older than 90 days'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { databaseDate } = await import('../app/helpers/database_values.js')
    const count = await db
      .from('search_events')
      .where('occurred_at', '<', databaseDate(DateTime.utc().minus({ days: 90 }).toJSDate()))
      .delete()
    this.logger.success(`Removed ${count} expired search events`)
  }
}

import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { DateTime } from 'luxon'
import { readdir, readFile, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import env from '#start/env'
export default class AccountPrune extends BaseCommand {
  static commandName = 'account:prune-tokens'
  static description = 'Remove expired/used action tokens and expired local account messages'
  static options: CommandOptions = { startApp: true }
  async run() {
    const { default: Security } =
      await import('../app/modules/accounts/account_security_service.js')
    new Security().requireEnabled()
    const { default: Token } = await import('#models/account_action_token')
    const { databaseDate } = await import('../app/helpers/database_values.js')
    const count = await Token.query()
      .where((q) => q.where('expires_at', '<=', databaseDate(new Date())).orWhereNotNull('used_at'))
      .delete()
    const directory = resolve(
      this.app.makePath('.'),
      env.get('ACCOUNT_MAIL_DIRECTORY', 'storage/account-mail')
    )
    const directories = [directory]
    if (env.get('CUSTOMER_MOBILE_ENABLED', false)) {
      const { default: db } = await import('@adonisjs/lucid/services/db')
      await db
        .from('customer_phone_challenges')
        .where('expires_at', '<=', databaseDate(new Date()))
        .delete()
      directories.push(this.app.makePath('storage/account-mail', 'sms'))
    }
    let removed = 0
    for (const mailbox of directories) {
      const files = await readdir(mailbox).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return []
        throw error
      })
      for (const file of files) {
        if (!/^[a-f0-9-]{36}\.json$/.test(file)) continue
        const message = JSON.parse(await readFile(resolve(mailbox, file), 'utf8')) as {
          expiresAt?: string
        }
        if (message.expiresAt && DateTime.fromISO(message.expiresAt) <= DateTime.utc()) {
          await unlink(resolve(mailbox, file))
          removed++
        }
      }
    }
    this.logger.success(
      `Removed ${count} expired/used tokens and ${removed} expired local messages`
    )
  }
}

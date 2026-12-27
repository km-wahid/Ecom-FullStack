import { mkdir, writeFile } from 'node:fs/promises'
import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

export default class DocsExport extends BaseCommand {
  static commandName = 'docs:export'
  static description = 'Export the live OpenAPI contract for local API and storefront tooling'
  static options: CommandOptions = { startApp: true }

  async run() {
    const { openapi } = await import('../app/modules/documentation/openapi.js')
    const document = JSON.stringify(openapi, null, 2) + '\n'
    await mkdir(this.app.makePath('docs'), { recursive: true })
    await Promise.all([
      writeFile(this.app.makePath('docs/openapi.json'), document),
      writeFile(this.app.makePath('ui/openapi.json'), document),
    ])
    this.logger.success('Generated local OpenAPI exports from API contracts and Vine validators')
  }
}

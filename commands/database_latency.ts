import { performance } from 'node:perf_hooks'
import { randomBytes } from 'node:crypto'
import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

export default class DatabaseLatency extends BaseCommand {
  static commandName = 'database:latency'
  static description =
    'Measure database query and password verification latency without changing data'
  static options: CommandOptions = { startApp: true }

  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { default: hash } = await import('@adonisjs/core/services/hash')
    try {
      const firstStart = performance.now()
      await db.rawQuery('SELECT 1 AS connection_check')
      this.logger.info(`Connection + first query: ${Math.round(performance.now() - firstStart)} ms`)
      const timings: number[] = []
      for (let index = 0; index < 5; index++) {
        const start = performance.now()
        await db.rawQuery('SELECT 1 AS connection_check')
        timings.push(performance.now() - start)
      }
      this.logger.info(
        `Warm query average: ${Math.round(timings.reduce((a, b) => a + b, 0) / timings.length)} ms`
      )
      const password = randomBytes(24).toString('hex')
      const encoded = await hash.make(password)
      const verifyStart = performance.now()
      await hash.verify(encoded, password)
      this.logger.info(`Password verification: ${Math.round(performance.now() - verifyStart)} ms`)
      this.logger.info('No accounts, sessions or database records were changed.')
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? String(error.code) : 'DATABASE_ERROR'
      this.logger.error(`Latency check failed (${code}); check database connectivity.`)
      this.exitCode = 1
    }
  }
}

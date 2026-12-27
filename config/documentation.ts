import env from '#start/env'
import app from '@adonisjs/core/services/app'

export default {
  enabled: env.get('API_DOCS_ENABLED', !app.inProduction),
  requireAdmin: app.inProduction,
}

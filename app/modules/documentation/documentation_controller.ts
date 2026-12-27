import { fileURLToPath } from 'node:url'
import type { HttpContext } from '@adonisjs/core/http'
import AppException from '#exceptions/app_exception'
import { documentationAssetValidator } from '#validators/documentation'
import { openapi } from './openapi.js'
import { swaggerHtml, swaggerInitializer } from './swagger_ui.js'

function assetPath(file: string) {
  try {
    return fileURLToPath(import.meta.resolve(`swagger-ui-dist/${file}`))
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND') {
      throw new AppException('DOCS_ASSETS_MISSING', 'Swagger UI assets are not installed', 503)
    }
    throw error
  }
}

export default class DocumentationController {
  async index({ response }: HttpContext) {
    assetPath('swagger-ui-bundle.js')
    response.header(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self' data:; base-uri 'none'; frame-ancestors 'none'"
    )
    return response.type('html').send(swaggerHtml)
  }

  async spec() {
    return openapi
  }

  async initializer({ response }: HttpContext) {
    return response.type('application/javascript').send(swaggerInitializer)
  }

  async asset({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(documentationAssetValidator)
    return response.download(assetPath(params.file))
  }
}

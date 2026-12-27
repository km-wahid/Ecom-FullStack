import { stat } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

const fingerprintedAsset = /^\/[\w-]+\.[a-f\d]{20}\.(?:js|css)$/
const publicAsset = /^\/(?:icon\.svg|robots\.txt|images\/[\w-]+\.webp)$/
const reservedPath = /^\/(?:api(?:\/|$)|docs(?:\/|$)|openapi\.json$)/

export default class StorefrontMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const method = request.method()
    if (method !== 'GET' && method !== 'HEAD') return next()

    const pathname = request.url()
    const immutable = fingerprintedAsset.test(pathname)
    const asset = immutable || publicAsset.test(pathname)

    if (!asset) {
      if (reservedPath.test(pathname) || pathname.includes('.')) return next()
      response.vary('Accept')
      if (request.accepts(['json', 'html']) !== 'html') return next()
    }

    const file = app.makePath('ui/dist', asset ? pathname.slice(1) : 'index.html')
    const info = await stat(file, { throwIfNoEntry: false })
    if (!info?.isFile()) return next()

    response.header('X-Content-Type-Options', 'nosniff')
    response.header('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'no-cache')
    return response.download(file)
  }
}

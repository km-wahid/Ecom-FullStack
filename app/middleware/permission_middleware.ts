import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import PermissionsService from '../modules/accounts/permissions_service.js'

import { permissionForRoute } from '#modules/accounts/permission_catalog'

export default class PermissionMiddleware {
  async handle(
    { auth, request, route }: HttpContext,
    next: NextFn,
    options?: { permission: string }
  ) {
    const guard = auth.use('admin')
    await guard.authenticate()
    const permission =
      options?.permission ?? permissionForRoute(request.method(), route?.pattern ?? '')
    await new PermissionsService().require(guard.getUserOrFail(), permission)
    return next()
  }
}

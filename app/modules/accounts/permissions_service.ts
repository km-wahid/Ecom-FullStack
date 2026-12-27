import type Admin from '#models/admin'
import db from '@adonisjs/lucid/services/db'
import AppException from '#exceptions/app_exception'
import { requireActive } from './accounts_service.js'

import { effectivePermissions } from './permission_catalog.js'

export default class PermissionsService {
  async keys(admin: Admin): Promise<string[]> {
    requireActive(admin)
    const query = db.from('permissions').distinct('permissions.key').orderBy('permissions.key')
    if (!admin.isSuperAdmin) {
      query
        .join('role_permissions', 'permissions.id', 'role_permissions.permission_id')
        .join('admin_roles', 'role_permissions.role_id', 'admin_roles.role_id')
        .where('admin_roles.admin_id', admin.id)
    }
    const rows = await query
    return effectivePermissions(rows.map((row) => row.key))
  }

  async require(admin: Admin, permission: string) {
    requireActive(admin)
    if (admin.isSuperAdmin) return
    const permissions = await this.keys(admin)
    if (!permissions.includes(permission)) {
      throw new AppException('FORBIDDEN', 'This action is not permitted', 403)
    }
  }
}

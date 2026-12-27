import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Admin from '#models/admin'
import Role from '#models/role'
import Permission from '#models/permission'
import AdminRole from '#models/admin_role'
import RolePermission from '#models/role_permission'
import AuditLog from '#models/audit_log'
import AppException from '#exceptions/app_exception'
import AccountSecurityService from './account_security_service.js'
export default class AdministrationService {
  private async owner(trx: TransactionClientContract, id: number) {
    const admins = await Admin.query({ client: trx }).orderBy('id').forUpdate()
    const actor = admins.find(
      (admin) =>
        admin.id === id && !admin.deletedAt && admin.status === 'active' && admin.isSuperAdmin
    )
    if (!actor)
      throw new AppException('SUPERADMIN_REQUIRED', 'An active superadmin is required', 403)
    return admins
  }
  private audit(
    trx: TransactionClientContract,
    actorId: number,
    action: string,
    targetType: string,
    id: number,
    newValues: Record<string, unknown> = {}
  ) {
    return AuditLog.create(
      {
        action,
        targetType,
        targetId: String(id),
        newValues,
        actorType: 'admin',
        actorAdminId: actorId,
      },
      { client: trx }
    )
  }
  staff(page = 1, perPage = 20) {
    return Admin.query()
      .whereNull('deleted_at')
      .preload('roles')
      .orderBy('id')
      .paginate(page, perPage)
  }
  roles(page = 1, perPage = 20) {
    return Role.query()
      .preload('permissions', (rows) => rows.orderBy('id'))
      .orderBy('id')
      .paginate(page, perPage)
  }
  permissions(page = 1, perPage = 20) {
    return Permission.query().orderBy('key').paginate(page, perPage)
  }
  async createStaff(actorId: number, input: { fullName: string; email: string; password: string }) {
    return db.transaction(async (trx) => {
      await this.owner(trx, actorId)
      const admin = await Admin.create(
        {
          fullName: input.fullName,
          email: input.email,
          password: input.password,
          status: 'active',
          isSuperAdmin: false,
        },
        { client: trx }
      )
      await admin.refresh()
      await admin.load('roles')
      await this.audit(trx, actorId, 'staff.created', 'admin', admin.id)
      return admin
    })
  }
  async updateStaff(
    actorId: number,
    id: number,
    input: { fullName?: string; status?: string; isSuperAdmin?: boolean },
    remove = false
  ) {
    return db.transaction(async (trx) => {
      const admins = await this.owner(trx, actorId)
      const target = admins.find((admin) => admin.id === id && !admin.deletedAt)
      if (!target) throw new AppException('ADMIN_NOT_FOUND', 'Staff account not found', 404)
      if (remove && id === actorId)
        throw new AppException(
          'SELF_DELETION_FORBIDDEN',
          'A signed-in admin cannot delete their own account',
          422
        )
      target.merge(input)
      if (remove) {
        target.deletedAt = DateTime.utc()
        target.status = 'suspended'
      }
      if (
        !admins.some((admin) => !admin.deletedAt && admin.status === 'active' && admin.isSuperAdmin)
      )
        throw new AppException('LAST_SUPERADMIN', 'Keep at least one active superadmin')
      await target.save()
      await new AccountSecurityService().invalidate('admin', id, trx)
      await this.audit(trx, actorId, remove ? 'staff.deleted' : 'staff.updated', 'admin', id, {
        status: target.status,
        isSuperAdmin: target.isSuperAdmin,
      })
      await target.load('roles')
      return target
    })
  }
  async assignRoles(actorId: number, id: number, roleIds: number[]) {
    return db.transaction(async (trx) => {
      const admins = await this.owner(trx, actorId)
      const target = admins.find((admin) => admin.id === id && !admin.deletedAt)
      if (!target) throw new AppException('ADMIN_NOT_FOUND', 'Staff account not found', 404)
      const roles = roleIds.length
        ? await Role.query({ client: trx }).whereIn('id', roleIds).orderBy('id').forUpdate()
        : []
      if (roles.length !== roleIds.length || new Set(roleIds).size !== roleIds.length)
        throw new AppException('INVALID_ROLES', 'Role IDs must exist and be unique', 422)
      await AdminRole.query({ client: trx }).where('admin_id', id).delete()
      for (const roleId of roleIds)
        await AdminRole.create({ adminId: id, roleId, assignedBy: actorId }, { client: trx })
      await new AccountSecurityService().invalidate('admin', id, trx)
      await this.audit(trx, actorId, 'staff.roles_replaced', 'admin', id, { roleIds })
      await target.load('roles')
      return target
    })
  }
  async saveRole(
    actorId: number,
    input: { name?: string; slug?: string; description?: string | null },
    id?: number
  ) {
    return db.transaction(async (trx) => {
      await this.owner(trx, actorId)
      const role = id
        ? await Role.query({ client: trx }).where('id', id).forUpdate().first()
        : new Role()
      if (!role) throw new AppException('ROLE_NOT_FOUND', 'Role not found', 404)
      if (role.isSystem)
        throw new AppException('SYSTEM_ROLE_IMMUTABLE', 'System roles cannot be changed')
      role.useTransaction(trx)
      await role.merge({ ...input, isSystem: false }).save()
      await role.refresh()
      await role.load('permissions')
      await this.audit(trx, actorId, 'role.saved', 'role', role.id)
      return role
    })
  }
  async removeRole(actorId: number, id: number) {
    await db.transaction(async (trx) => {
      await this.owner(trx, actorId)
      const role = await Role.query({ client: trx }).where('id', id).forUpdate().first()
      if (!role) throw new AppException('ROLE_NOT_FOUND', 'Role not found', 404)
      if (role.isSystem)
        throw new AppException('SYSTEM_ROLE_IMMUTABLE', 'System roles cannot be changed')
      if (await AdminRole.query({ client: trx }).where('role_id', id).first())
        throw new AppException('ROLE_IN_USE', 'Remove staff assignments before deleting this role')
      await RolePermission.query({ client: trx }).where('role_id', id).delete()
      await role.delete()
      await this.audit(trx, actorId, 'role.deleted', 'role', id)
    })
  }
  async assignPermissions(actorId: number, id: number, permissionIds: number[]) {
    return db.transaction(async (trx) => {
      await this.owner(trx, actorId)
      const role = await Role.query({ client: trx }).where('id', id).forUpdate().first()
      if (!role) throw new AppException('ROLE_NOT_FOUND', 'Role not found', 404)
      if (role.isSystem)
        throw new AppException('SYSTEM_ROLE_IMMUTABLE', 'System roles cannot be changed')
      const permissions = permissionIds.length
        ? await Permission.query({ client: trx }).whereIn('id', permissionIds)
        : []
      if (
        permissions.length !== permissionIds.length ||
        new Set(permissionIds).size !== permissionIds.length
      )
        throw new AppException(
          'INVALID_PERMISSIONS',
          'Permission IDs must exist and be unique',
          422
        )
      await RolePermission.query({ client: trx }).where('role_id', id).delete()
      for (const permissionId of permissionIds)
        await RolePermission.create({ roleId: id, permissionId }, { client: trx })
      await this.audit(trx, actorId, 'role.permissions_replaced', 'role', id, { permissionIds })
      await role.load('permissions')
      return role
    })
  }
}

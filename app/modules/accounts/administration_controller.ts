import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/administration'
import { idValidator, paginationValidator } from '#validators/catalog'
import AdministrationService from './administration_service.js'
import StaffTransformer from './staff_transformer.js'
import RoleTransformer from './role_transformer.js'
import PermissionTransformer from './permission_transformer.js'
export default class AdministrationController {
  private administration = new AdministrationService()
  async staff({ request, serialize }: HttpContext) {
    const { page, perPage } = await request.validateUsing(paginationValidator)
    const rows = await this.administration.staff(page, perPage)
    return serialize(StaffTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async roles({ request, serialize }: HttpContext) {
    const { page, perPage } = await request.validateUsing(paginationValidator)
    const rows = await this.administration.roles(page, perPage)
    return serialize(RoleTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async permissions({ request, serialize }: HttpContext) {
    const { page, perPage } = await request.validateUsing(paginationValidator)
    const rows = await this.administration.permissions(page, perPage)
    return serialize(PermissionTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async storeStaff({ request, auth, response, serialize }: HttpContext) {
    const input = await request.validateUsing(validators.staffCreateValidator)
    return response.created(
      await serialize({
        staff: StaffTransformer.transform(
          await this.administration.createStaff(auth.use('admin').getUserOrFail().id, input)
        ),
      })
    )
  }
  async updateStaff({ request, auth, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.staffUpdateValidator)
    return serialize({
      staff: StaffTransformer.transform(
        await this.administration.updateStaff(
          auth.use('admin').getUserOrFail().id,
          params.id,
          input
        )
      ),
    })
  }
  async destroyStaff({ request, auth, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.administration.updateStaff(auth.use('admin').getUserOrFail().id, params.id, {}, true)
    return response.noContent()
  }
  async assignRoles({ request, auth, serialize }: HttpContext) {
    const { params, roleIds } = await request.validateUsing(validators.staffRolesValidator)
    return serialize({
      staff: StaffTransformer.transform(
        await this.administration.assignRoles(
          auth.use('admin').getUserOrFail().id,
          params.id,
          roleIds
        )
      ),
    })
  }
  async storeRole({ request, auth, response, serialize }: HttpContext) {
    const input = await request.validateUsing(validators.roleCreateValidator)
    return response.created(
      await serialize({
        role: RoleTransformer.transform(
          await this.administration.saveRole(auth.use('admin').getUserOrFail().id, input)
        ),
      })
    )
  }
  async updateRole({ request, auth, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.roleUpdateValidator)
    return serialize({
      role: RoleTransformer.transform(
        await this.administration.saveRole(auth.use('admin').getUserOrFail().id, input, params.id)
      ),
    })
  }
  async destroyRole({ request, auth, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.administration.removeRole(auth.use('admin').getUserOrFail().id, params.id)
    return response.noContent()
  }
  async assignPermissions({ request, auth, serialize }: HttpContext) {
    const { params, permissionIds } = await request.validateUsing(
      validators.rolePermissionsValidator
    )
    return serialize({
      role: RoleTransformer.transform(
        await this.administration.assignPermissions(
          auth.use('admin').getUserOrFail().id,
          params.id,
          permissionIds
        )
      ),
    })
  }
}

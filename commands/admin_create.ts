import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import db from '@adonisjs/lucid/services/db'
import Admin from '#models/admin'
import Role from '#models/role'
import { adminCreateValidator } from '#validators/user'
import AppException from '#exceptions/app_exception'

export default class AdminCreate extends BaseCommand {
  static commandName = 'admin:create'
  static description = 'Provision a staff account using a hidden password prompt'
  static options: CommandOptions = { startApp: true }

  @flags.string({ description: 'Existing role slug to assign' })
  declare role: string | undefined

  @flags.boolean({ description: 'Explicitly grant unrestricted administrator access' })
  declare superAdmin: boolean

  async run() {
    if (!this.role && !this.superAdmin) {
      this.logger.error('Supply --role=<existing-slug> or explicitly use --super-admin')
      this.exitCode = 1
      return
    }
    const input = await adminCreateValidator.validate({
      fullName: await this.prompt.ask('Full name'),
      email: await this.prompt.ask('Email'),
      password: await this.prompt.secure('Password'),
      passwordConfirmation: await this.prompt.secure('Confirm password'),
    })
    await db.transaction(async (trx) => {
      const role = this.role
        ? await Role.query({ client: trx }).where('slug', this.role).first()
        : null
      if (this.role && !role) throw new AppException('ROLE_NOT_FOUND', 'Role does not exist', 404)
      const admin = await Admin.create(
        {
          fullName: input.fullName,
          email: input.email,
          password: input.password,
          status: 'active',
          isSuperAdmin: Boolean(this.superAdmin),
        },
        { client: trx }
      )
      if (role) {
        await trx.table('admin_roles').insert({ admin_id: admin.id, role_id: role.id })
      }
    })
    this.logger.success('Staff account created')
  }
}

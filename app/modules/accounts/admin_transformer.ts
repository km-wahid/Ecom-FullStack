import type Admin from '#models/admin'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class AdminTransformer extends BaseTransformer<Admin> {
  constructor(
    admin: Admin,
    private permissions: string[]
  ) {
    super(admin)
  }

  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'fullName', 'email', 'isSuperAdmin']),
      permissions: this.permissions,
    }
  }
}

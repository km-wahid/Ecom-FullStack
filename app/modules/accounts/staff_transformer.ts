import { BaseTransformer } from '@adonisjs/core/transformers'
import type Admin from '#models/admin'
export default class StaffTransformer extends BaseTransformer<Admin> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'fullName',
        'email',
        'status',
        'isSuperAdmin',
        'lastLoginAt',
        'createdAt',
      ]),
      roles: this.resource.roles.map((role) => ({ id: role.id, name: role.name, slug: role.slug })),
    }
  }
}

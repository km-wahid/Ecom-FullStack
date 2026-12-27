import { BaseTransformer } from '@adonisjs/core/transformers'
import type Role from '#models/role'
export default class RoleTransformer extends BaseTransformer<Role> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'name', 'slug', 'description', 'isSystem']),
      permissions: this.resource.permissions.map((permission) => ({
        id: permission.id,
        key: permission.key,
        module: permission.module,
        description: permission.description,
      })),
    }
  }
}

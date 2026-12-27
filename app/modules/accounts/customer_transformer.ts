import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class CustomerTransformer extends BaseTransformer<User> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'fullName', 'email', 'phone', 'createdAt', 'updatedAt']),
      phoneVerifiedAt: this.resource.phoneVerifiedAt ?? null,
      emailVerifiedAt: this.resource.emailVerifiedAt ?? null,
    }
  }
}

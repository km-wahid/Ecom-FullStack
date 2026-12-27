import { BaseTransformer } from '@adonisjs/core/transformers'
import type SupportMessage from '#models/support_message'
export default class MessageTransformer extends BaseTransformer<SupportMessage> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'body', 'createdAt']),
      author:
        this.resource.actorType === 'system' &&
        this.resource.systemAction === 'guest_support_message'
          ? 'guest'
          : this.resource.actorType,
    }
  }
}

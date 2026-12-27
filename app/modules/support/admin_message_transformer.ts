import MessageTransformer from './message_transformer.js'
export default class AdminMessageTransformer extends MessageTransformer {
  toObject() {
    return {
      ...super.toObject(),
      ...this.pick(this.resource, ['isInternal', 'actorAdminId', 'actorUserId']),
    }
  }
}

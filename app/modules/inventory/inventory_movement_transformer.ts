import type InventoryMovement from '#models/inventory_movement'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class InventoryMovementTransformer extends BaseTransformer<InventoryMovement> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'variantId',
      'changeQty',
      'reason',
      'operationKey',
      'note',
      'actorAdminId',
      'createdAt',
    ])
  }
}

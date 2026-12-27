import type { HttpContext } from '@adonisjs/core/http'
import { stockAdjustmentValidator } from '#validators/commerce'
import InventoryService from './inventory_service.js'
import InventoryMovementTransformer from './inventory_movement_transformer.js'

export default class InventoryController {
  async store({ request, auth, serialize, response }: HttpContext) {
    const input = await request.validateUsing(stockAdjustmentValidator)
    const movement = await new InventoryService().adjust(
      input,
      auth.use('admin').getUserOrFail().id
    )
    return response.created(
      await serialize({ movement: InventoryMovementTransformer.transform(movement) })
    )
  }
}

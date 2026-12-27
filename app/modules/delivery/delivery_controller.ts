import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/delivery'
import { idValidator, paginationValidator } from '#validators/catalog'
import DeliveryService from './delivery_service.js'
import AreaTransformer from './area_transformer.js'
import ZoneTransformer from './zone_transformer.js'
export default class DeliveryController {
  private delivery = new DeliveryService()
  async areas({ request, serialize }: HttpContext) {
    const rows = await this.delivery.areas(
      await request.validateUsing(validators.areaListValidator)
    )
    return serialize(AreaTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async adminAreas({ request, serialize }: HttpContext) {
    const rows = await this.delivery.areas(
      await request.validateUsing(validators.areaListValidator),
      true
    )
    return serialize(AreaTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async storeArea({ request, response, serialize }: HttpContext) {
    const input = await request.validateUsing(validators.areaCreateValidator)
    return response.created(
      await serialize({ area: AreaTransformer.transform(await this.delivery.saveArea(input)) })
    )
  }
  async updateArea({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.areaUpdateValidator)
    return serialize({
      area: AreaTransformer.transform(await this.delivery.saveArea(input, params.id)),
    })
  }
  async destroyArea({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.delivery.saveArea({ isActive: false }, params.id)
    return response.noContent()
  }
  async checkoutRates({ serialize }: HttpContext) {
    return serialize({ zones: ZoneTransformer.transform(await this.delivery.checkoutRates()) })
  }
  async options({ request, serialize }: HttpContext) {
    const { areaId } = await request.validateUsing(validators.deliveryOptionsValidator)
    const result = await this.delivery.options(areaId)
    return serialize({
      zone: ZoneTransformer.transform(result.zone),
      areaPath: AreaTransformer.transform(result.areaPath),
    })
  }
  async zones({ request, serialize }: HttpContext) {
    const { page, perPage } = await request.validateUsing(paginationValidator)
    const rows = await this.delivery.zones(page, perPage)
    return serialize(ZoneTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async zone({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    const result = await this.delivery.zone(params.id)
    return serialize({ zone: ZoneTransformer.transform(result.zone), areaIds: result.areaIds })
  }
  async storeZone({ request, response, serialize }: HttpContext) {
    const input = await request.validateUsing(validators.zoneCreateValidator)
    return response.created(
      await serialize({ zone: ZoneTransformer.transform(await this.delivery.saveZone(input)) })
    )
  }
  async updateZone({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.zoneUpdateValidator)
    return serialize({
      zone: ZoneTransformer.transform(await this.delivery.saveZone(input, params.id)),
    })
  }
  async destroyZone({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.delivery.saveZone({ isActive: false }, params.id)
    return response.noContent()
  }
  async replaceAreas({ request, serialize }: HttpContext) {
    const { params, areaIds } = await request.validateUsing(validators.zoneAreasValidator)
    const result = await this.delivery.replaceAreas(params.id, areaIds)
    return serialize({ zone: ZoneTransformer.transform(result.zone), areaIds: result.areaIds })
  }
}

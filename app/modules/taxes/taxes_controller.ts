import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/taxes'
import { idValidator, paginationValidator } from '#validators/catalog'
import TaxesService from './taxes_service.js'
import TaxClassTransformer from './tax_class_transformer.js'
import TaxRateTransformer from './tax_rate_transformer.js'
export default class TaxesController {
  private taxes = new TaxesService()
  async index({ request, serialize }: HttpContext) {
    const { page, perPage } = await request.validateUsing(paginationValidator)
    const rows = await this.taxes.classes(page, perPage)
    return serialize(TaxClassTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async store({ request, response, serialize }: HttpContext) {
    const input = await request.validateUsing(validators.taxClassCreateValidator)
    return response.created(
      await serialize({
        taxClass: TaxClassTransformer.transform(await this.taxes.saveClass(input)),
      })
    )
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.taxClassUpdateValidator)
    return serialize({
      taxClass: TaxClassTransformer.transform(await this.taxes.saveClass(input, params.id)),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.taxes.removeClass(params.id)
    return response.noContent()
  }
  async rates({ request, serialize }: HttpContext) {
    const { params, page, perPage } = await request.validateUsing(validators.taxRateListValidator)
    const rows = await this.taxes.rates(params.id, page, perPage)
    return serialize(TaxRateTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async storeRate({ request, response, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.taxRateCreateValidator)
    return response.created(
      await serialize({
        rate: TaxRateTransformer.transform(await this.taxes.saveRate(params.id, input)),
      })
    )
  }
  async updateRate({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.taxRateUpdateValidator)
    return serialize({
      rate: TaxRateTransformer.transform(
        await this.taxes.saveRate(params.id, input, params.rateId)
      ),
    })
  }
  async destroyRate({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(validators.taxRateIdValidator)
    await this.taxes.saveRate(params.id, { isActive: false }, params.rateId)
    return response.noContent()
  }
}

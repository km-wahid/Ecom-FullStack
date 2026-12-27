import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/merchandising'
import { idValidator, paginationValidator } from '#validators/catalog'
import AttributesService from './attributes_service.js'
import AttributeValueTransformer from './attribute_value_transformer.js'
import AttributeTransformer from './attribute_transformer.js'
export default class AttributesController {
  private attributes = new AttributesService()
  async index({ request, serialize }: HttpContext) {
    const input = await request.validateUsing(paginationValidator)
    const rows = await this.attributes.list(input.page, input.perPage)
    return serialize(AttributeTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async store({ request, response, serialize }: HttpContext) {
    return response.created(
      await serialize({
        attribute: AttributeTransformer.transform(
          await this.attributes.create(
            await request.validateUsing(validators.attributeCreateValidator)
          )
        ),
      })
    )
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.attributeUpdateValidator)
    return serialize({
      attribute: AttributeTransformer.transform(await this.attributes.update(params.id, input)),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.attributes.remove(params.id)
    return response.noContent()
  }
  async storeValue({ request, response, serialize }: HttpContext) {
    const { params, value } = await request.validateUsing(validators.valueCreateValidator)
    const row = await this.attributes.value(params.id, { value })
    return response.created(await serialize({ value: AttributeValueTransformer.transform(row) }))
  }
  async updateValue({ request, serialize }: HttpContext) {
    const { params, value } = await request.validateUsing(validators.valueUpdateValidator)
    const row = await this.attributes.value(params.id, { value }, params.valueId)
    return serialize({ value: AttributeValueTransformer.transform(row) })
  }
  async destroyValue({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(validators.valueIdValidator)
    await this.attributes.removeValue(params.id, params.valueId)
    return response.noContent()
  }
  async orderValues({ request, serialize }: HttpContext) {
    const { params, valueIds } = await request.validateUsing(validators.valueOrderValidator)
    const values = await this.attributes.reorder(params.id, valueIds)
    return serialize({ values: AttributeValueTransformer.transform(values) })
  }
  async assignProduct({ request, response }: HttpContext) {
    const { params, valueIds } = await request.validateUsing(validators.productAttributesValidator)
    await this.attributes.assign(params.id, valueIds)
    return response.noContent()
  }
  async assignVariant({ request, response }: HttpContext) {
    const { params, valueIds } = await request.validateUsing(validators.variantAttributesValidator)
    await this.attributes.assign(params.id, valueIds, params.variantId)
    return response.noContent()
  }
}

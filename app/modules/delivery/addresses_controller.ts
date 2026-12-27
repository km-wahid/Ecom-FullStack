import type { HttpContext } from '@adonisjs/core/http'
import { addressCreateValidator, addressUpdateValidator } from '#validators/delivery'
import { idValidator } from '#validators/catalog'
import AddressService from './address_service.js'
import AddressTransformer from './address_transformer.js'
export default class AddressesController {
  private addresses = new AddressService()
  async index({ auth, serialize }: HttpContext) {
    return serialize({
      addresses: AddressTransformer.transform(
        await this.addresses.list(auth.use('customer').getUserOrFail().id)
      ),
    })
  }
  async show({ request, auth, serialize }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    return serialize({
      address: AddressTransformer.transform(
        await this.addresses.get(auth.use('customer').getUserOrFail().id, params.id)
      ),
    })
  }
  async store({ request, auth, response, serialize }: HttpContext) {
    const input = await request.validateUsing(addressCreateValidator)
    return response.created(
      await serialize({
        address: AddressTransformer.transform(
          await this.addresses.save(auth.use('customer').getUserOrFail().id, input)
        ),
      })
    )
  }
  async update({ request, auth, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(addressUpdateValidator)
    return serialize({
      address: AddressTransformer.transform(
        await this.addresses.save(auth.use('customer').getUserOrFail().id, input, params.id)
      ),
    })
  }
  async destroy({ request, auth, response }: HttpContext) {
    const { params } = await request.validateUsing(idValidator)
    await this.addresses.remove(auth.use('customer').getUserOrFail().id, params.id)
    return response.noContent()
  }
}

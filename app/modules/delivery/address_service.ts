import db from '@adonisjs/lucid/services/db'
import Address from '#models/address'
import User from '#models/user'
import AppException from '#exceptions/app_exception'
import type { NewAddress } from '#validators/delivery'
import DeliveryService from './delivery_service.js'
import env from '#start/env'
import { requireActive } from '../accounts/accounts_service.js'
export default class AddressService {
  list(userId: number) {
    return Address.query()
      .where('user_id', userId)
      .orderBy('is_default', 'desc')
      .orderBy('id')
      .preload('area')
  }
  async get(userId: number, id: number) {
    const address = await Address.query()
      .where('user_id', userId)
      .where('id', id)
      .preload('area')
      .first()
    if (!address) throw new AppException('ADDRESS_NOT_FOUND', 'Address not found', 404)
    return address
  }
  async save(userId: number, input: Partial<NewAddress>, id?: number) {
    return db.transaction(async (trx) => {
      const user = await User.query({ client: trx }).where('id', userId).forUpdate().first()
      if (!user) throw new AppException('UNAUTHENTICATED', 'Sign in again', 401)
      requireActive(user)
      const addresses = await Address.query({ client: trx }).where('user_id', userId).orderBy('id')
      const address = id ? addresses.find((row) => row.id === id) : new Address()
      if (!address) throw new AppException('ADDRESS_NOT_FOUND', 'Address not found', 404)
      if (!id && addresses.length >= 20)
        throw new AppException('ADDRESS_LIMIT', 'An account supports at most 20 addresses', 422)
      const { isDefault, landmark, ...data } = input
      if (landmark !== undefined && !env.get('CUSTOMER_MOBILE_ENABLED', false))
        throw new AppException(
          'ADDRESS_LANDMARK_UNAVAILABLE',
          'Landmark saving requires schema activation',
          503
        )
      if (landmark !== undefined) address.landmark = landmark
      address.useTransaction(trx)
      address.merge({ ...data, userId })
      await new DeliveryService().path(address.areaId, trx)
      if (isDefault === false && address.isDefault && addresses.length > 1)
        throw new AppException(
          'DEFAULT_ADDRESS_REQUIRED',
          'Choose another default address before removing this default',
          422
        )
      const makeDefault =
        !addresses.some((row) => row.isDefault) || isDefault === true || address.isDefault === true
      if (makeDefault) {
        const otherDefaults = Address.query({ client: trx })
          .where('user_id', userId)
          .where('is_default', true)
        if (id) otherDefaults.whereNot('id', id)
        await otherDefaults.update({ isDefault: false })
      }
      address.isDefault = makeDefault
      await address.save()
      await address.refresh()
      await address.load('area')
      return address
    })
  }
  async remove(userId: number, id: number) {
    await db.transaction(async (trx) => {
      await User.query({ client: trx }).where('id', userId).forUpdate().first()
      const address = await Address.query({ client: trx })
        .where('user_id', userId)
        .where('id', id)
        .first()
      if (!address) throw new AppException('ADDRESS_NOT_FOUND', 'Address not found', 404)
      const wasDefault = address.isDefault
      await address.delete()
      if (wasDefault) {
        const next = await Address.query({ client: trx })
          .where('user_id', userId)
          .orderBy('id')
          .first()
        if (next) await next.merge({ isDefault: true }).save()
      }
    })
  }
}

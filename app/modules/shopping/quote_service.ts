import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Address from '#models/address'
import ProductVariant from '#models/product_variant'
import AppException from '#exceptions/app_exception'
import CartService, { type CartOwner } from './cart_service.js'
import DeliveryService from '../delivery/delivery_service.js'
import TaxesService from '../taxes/taxes_service.js'
import { linePrice } from '../orders/commerce_rules.js'

export default class QuoteService {
  async create(owner: CartOwner, input: { addressId?: number; areaId?: number; zoneId?: number }) {
    if ([input.addressId, input.areaId, input.zoneId].filter((id) => id !== undefined).length !== 1)
      throw new AppException(
        'DESTINATION_REQUIRED',
        'Choose exactly one saved address, delivery area or delivery rate',
        422
      )
    return db.transaction(async (trx) => {
      let areaId = input.areaId
      if (input.addressId !== undefined) {
        if (!owner.userId)
          throw new AppException('UNAUTHENTICATED', 'Sign in to use a saved address', 401)
        const address = await Address.query({ client: trx })
          .where('id', input.addressId)
          .where('user_id', owner.userId)
          .first()
        if (!address) throw new AppException('ADDRESS_NOT_FOUND', 'Address not found', 404)
        areaId = address.areaId
      }
      const cart = await new CartService().view(owner, trx)
      if (!cart.items.length)
        throw new AppException('CART_EMPTY', 'Add products before requesting a quote', 422)
      if (!cart.canCheckout)
        throw new AppException(
          'CART_REQUIRES_REVIEW',
          'Review unavailable products and quantities in your cart',
          422
        )
      const now = DateTime.utc()
      const delivery = new DeliveryService()
      const destination = areaId === undefined ? null : await delivery.options(areaId, trx)
      const zone =
        destination?.zone ?? (await delivery.checkoutRates(trx).where('id', input.zoneId!).first())
      if (!zone)
        throw new AppException(
          'DELIVERY_UNAVAILABLE',
          'The selected delivery rate is unavailable',
          422
        )
      const variants = await ProductVariant.query({ client: trx })
        .whereIn(
          'id',
          cart.items.map((item) => item.variantId)
        )
        .preload('product')
      const classIds = [
        ...new Set(
          variants
            .map((variant) => variant.product.taxClassId)
            .filter((id): id is number => id !== null)
        ),
      ]
      const rates = await new TaxesService().effective(classIds, now, trx)
      let subtotal = 0n
      let tax = 0n
      let includedTax = 0n
      const items = cart.items.map((item) => {
        const variant = variants.find((row) => row.id === item.variantId)!
        const rate =
          variant.product.taxClassId === null ? undefined : rates.get(variant.product.taxClassId)
        const amounts = linePrice(
          item.unitPrice,
          item.quantity,
          rate?.rateBps ?? 0,
          rate?.inclusive ?? false
        )
        subtotal += amounts.subtotal
        tax += amounts.tax
        includedTax += amounts.includedTax
        return {
          variantId: item.variantId,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: amounts.subtotal.toString(),
          tax: amounts.tax.toString(),
          includedTax: amounts.includedTax.toString(),
          total: amounts.total.toString(),
          taxRateBps: rate?.rateBps ?? 0,
          taxInclusive: rate?.inclusive ?? false,
        }
      })
      const threshold = zone.freeDeliveryThreshold
      const deliveryFee =
        threshold !== null && subtotal >= BigInt(threshold) ? 0n : BigInt(zone.fee)
      const total = subtotal + tax + deliveryFee
      if (total > BigInt(Number.MAX_SAFE_INTEGER))
        throw new AppException('ORDER_TOTAL_LIMIT', 'Order amount exceeds the supported limit', 422)
      return {
        currency: 'BDT' as const,
        quotedAt: now.toISO()!,
        addressId: input.addressId ?? null,
        areaId: areaId ?? null,
        zoneId: zone.id,
        minDeliveryDays: zone.minDays,
        maxDeliveryDays: zone.maxDays,
        items,
        subtotal: subtotal.toString(),
        discount: '0',
        tax: tax.toString(),
        includedTax: includedTax.toString(),
        deliveryFee: deliveryFee.toString(),
        total: total.toString(),
        freeDeliveryThreshold: threshold,
        remainingForFreeDelivery:
          threshold === null
            ? null
            : (BigInt(threshold) > subtotal ? BigInt(threshold) - subtotal : 0n).toString(),
      }
    })
  }
}
export type CheckoutQuote = Awaited<ReturnType<QuoteService['create']>>

import { databaseDate, encodeJson, decodeJson, readDate } from '../../helpers/database_values.js'
import { randomUUID } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import AppException from '#exceptions/app_exception'
import ProductsService from '../catalog/products_service.js'
import TaxesService from '../taxes/taxes_service.js'
import { DateTime } from 'luxon'
import { checkoutValidator, reservationPolicyValidator } from '#validators/commerce'
import {
  actorColumns,
  defaultReservationPolicy,
  identityHash,
  linePrice,
  requireStock,
  sha256,
} from './commerce_rules.js'
import { reclaimVariant, history } from './commerce_database.js'

export type CheckoutIdentity = { userId: number } | { guestToken: string }

export default class CheckoutService {
  async create(input: unknown, identity: CheckoutIdentity, codOnly = false) {
    const data = await checkoutValidator.validate(input)
    if (data.contact.alternatePhone === data.contact.phone)
      throw new AppException(
        'ALTERNATE_PHONE_DUPLICATE',
        'Use a different alternate phone number',
        422
      )
    if (data.addressId && !('userId' in identity))
      throw new AppException('ADDRESS_NOT_FOUND', 'Address not found', 404)
    if ('guestToken' in identity && identity.guestToken.length < 32) {
      throw new AppException('INVALID_GUEST_IDENTITY', 'A secure guest identity is required', 422)
    }
    const secret = env.get('APP_KEY').release()
    const ownerHash = identityHash(
      'userId' in identity ? `user:${identity.userId}` : `guest:${identity.guestToken}`,
      secret
    )
    const sortedItems = [...data.items].sort((a, b) => a.variantId - b.variantId)
    if (new Set(sortedItems.map((item) => item.variantId)).size !== sortedItems.length) {
      throw new AppException('DUPLICATE_VARIANT', 'Each variant must appear only once', 422)
    }
    const requestHash = sha256(JSON.stringify({ ...data, items: sortedItems }))
    const result = await db.transaction(async (trx) => {
      if ('userId' in identity) {
        const user = await trx
          .from('users')
          .where('id', identity.userId)
          .where('status', 'active')
          .whereNull('deleted_at')
          .first()
        if (!user) throw new AppException('FORBIDDEN', 'This account cannot place an order', 403)
      }
      const requestedAt = new Date()
      await trx
        .table('checkout_idempotency')
        .insert({
          owner_hash: ownerHash,
          key: data.idempotencyKey,
          request_hash: requestHash,
          expires_at: databaseDate(new Date(requestedAt.getTime() + 7 * 86400000)),
        })
        .onConflict(['owner_hash', 'key'])
        .ignore()
      // A competing insert waits for the winning transaction before this row is read.
      const claim = await trx
        .from('checkout_idempotency')
        .where('owner_hash', ownerHash)
        .where('key', data.idempotencyKey)
        .forUpdate()
        .firstOrFail()
      if (claim.request_hash !== requestHash)
        throw new AppException(
          'IDEMPOTENCY_CONFLICT',
          'This checkout key was used for different contents'
        )
      if (claim.order_id) return trx.from('orders').where('id', claim.order_id).firstOrFail()
      if (data.addressId && 'userId' in identity) {
        const saved = await trx
          .from('addresses')
          .where('id', data.addressId)
          .where('user_id', identity.userId)
          .first()
        if (!saved) throw new AppException('ADDRESS_NOT_FOUND', 'Address not found', 404)
        if (
          saved.area_id !== data.shipping.areaId ||
          saved.address_line !== data.shipping.addressLine ||
          saved.recipient_name !== data.contact.name ||
          saved.phone !== data.contact.phone ||
          (saved.landmark ?? '') !== (data.shipping.landmark ?? '')
        )
          throw new AppException(
            'SAVED_ADDRESS_CHANGED',
            'Review the saved delivery address again',
            409
          )
        data.shipping.postalCode = saved.postal_code ?? undefined
      }
      const variants = await trx
        .from('product_variants')
        .whereIn(
          'id',
          sortedItems.map((item) => item.variantId)
        )
        .orderBy('id')
        .forUpdate()
      if (variants.length !== sortedItems.length)
        throw new AppException('VARIANT_NOT_FOUND', 'A selected variant is unavailable', 404)
      const now = new Date()
      const method = await trx
        .from('payment_methods')
        .where('id', data.paymentMethodId)
        .where('is_active', true)
        .first()
      if (!method)
        throw new AppException(
          'PAYMENT_METHOD_UNAVAILABLE',
          'Select an available payment method',
          422
        )
      if (codOnly && method.kind !== 'cod')
        throw new AppException(
          'PAYMENT_METHOD_UNAVAILABLE',
          'Only cash on delivery is currently supported',
          422
        )
      const zone = await trx
        .from('delivery_zones')
        .where('id', data.deliveryZoneId)
        .where('is_active', true)
        .first()
      if (!zone || (method.kind === 'cod' && !zone.cod_available))
        throw new AppException(
          'DELIVERY_UNAVAILABLE',
          'The selected delivery or payment option is unavailable',
          422
        )
      const areaPath: { id: number; name: string }[] = []
      const seen = new Set<number>()
      let areaId: number | null = data.shipping.areaId ?? null
      let mappedZone: number | null = null
      let district: string | undefined
      let standaloneArea = false
      while (areaId !== null) {
        if (seen.has(areaId) || seen.size >= 10)
          throw new AppException(
            'DELIVERY_CONFIGURATION',
            'Delivery configuration needs review',
            503
          )
        seen.add(areaId)
        const area = await trx
          .from('delivery_areas')
          .where('id', areaId)
          .where('is_active', true)
          .first()
        if (!area)
          throw new AppException('DELIVERY_UNAVAILABLE', 'This delivery area is unavailable', 422)
        if (areaPath.length === 0 && !['area', 'upazila'].includes(area.kind))
          throw new AppException(
            'DELIVERY_AREA_REQUIRED',
            'Choose an area or upazila within the district',
            422
          )
        if (areaPath.length === 0) standaloneArea = area.kind === 'area' && area.parent_id === null
        if (area.kind === 'district') district = area.name
        areaPath.push({ id: area.id, name: area.name })
        if (mappedZone === null) {
          const mapping = await trx.from('delivery_zone_areas').where('area_id', area.id).first()
          if (mapping) mappedZone = mapping.zone_id
        }
        areaId = area.parent_id
      }
      if (data.shipping.areaId !== undefined && !district && !standaloneArea)
        throw new AppException(
          'DISTRICT_REQUIRED',
          'Choose an area with a configured district',
          422
        )
      if (data.shipping.areaId !== undefined && mappedZone !== zone.id)
        throw new AppException(
          'DELIVERY_UNAVAILABLE',
          'The selected zone does not serve this address',
          422
        )
      const setting = await trx
        .from('settings')
        .where('key', 'inventory.reservation_policy')
        .first()
      const policy = await reservationPolicyValidator.validate(
        decodeJson(setting?.value) ?? defaultReservationPolicy
      )
      const expiresAt = new Date(
        now.getTime() + (method.kind === 'cod' ? policy.codHours : policy.advanceHours) * 3600000
      )
      let subtotal = 0n
      let tax = 0n
      const lines: Record<string, unknown>[] = []
      const products = await new ProductsService()
        .publicQuery()
        .useTransaction(trx)
        .whereIn(
          'products.id',
          variants.map((variant) => variant.product_id)
        )
      const classIds = [
        ...new Set(
          products.map((product) => product.taxClassId).filter((id): id is number => id !== null)
        ),
      ]
      const rates = await new TaxesService().effective(classIds, DateTime.fromJSDate(now), trx)
      const options = await trx
        .from('variant_attribute_values')
        .join('attributes', 'variant_attribute_values.attribute_id', 'attributes.id')
        .join(
          'attribute_values',
          'variant_attribute_values.attribute_value_id',
          'attribute_values.id'
        )
        .whereIn(
          'variant_attribute_values.variant_id',
          variants.map((variant) => variant.id)
        )
        .orderBy('attributes.id')
        .select('variant_attribute_values.variant_id', 'attributes.name', 'attribute_values.value')
      for (const [index, variant] of variants.entries()) {
        const quantity = sortedItems[index].quantity
        const product = products.find((row) => row.id === variant.product_id)
        if (!product || !variant.is_active || variant.deleted_at)
          throw new AppException('PRODUCT_UNAVAILABLE', 'A selected product is unavailable', 422)
        if (quantity < variant.min_purchase_qty) {
          throw new AppException(
            'QUANTITY_LIMIT',
            'A selected quantity exceeds the purchase limits',
            422
          )
        }
        const reclaimed = await reclaimVariant(trx, variant.id, now)
        requireStock(variant.stock_qty, variant.reserved_qty - reclaimed, quantity)
        const onSale =
          variant.sale_price !== null &&
          readDate(variant.sale_starts_at) <= now &&
          readDate(variant.sale_ends_at) > now
        const price = String(onSale ? variant.sale_price : variant.price)
        const rate = product.taxClassId === null ? undefined : rates.get(product.taxClassId)
        const amounts = linePrice(price, quantity, rate?.rateBps ?? 0, rate?.inclusive ?? false)
        subtotal += amounts.subtotal
        tax += amounts.tax
        lines.push({
          variant_id: variant.id,
          product_id: product.id,
          product_name: product.name,
          sku: variant.sku,
          options_snapshot: encodeJson(
            options
              .filter((option) => option.variant_id === variant.id)
              .map(({ name, value }) => ({ name, value }))
          ),
          unit_price: price,
          quantity,
          discount: '0',
          tax: amounts.tax.toString(),
          tax_snapshot: encodeJson({
            rateBps: rate?.rateBps ?? 0,
            inclusive: rate?.inclusive ?? false,
            includedTax: amounts.includedTax.toString(),
            name: rate?.name ?? null,
          }),
          line_total: amounts.total.toString(),
        })
      }
      const deliveryFee =
        zone.free_delivery_threshold !== null && subtotal >= BigInt(zone.free_delivery_threshold)
          ? 0n
          : BigInt(zone.fee)
      const total = subtotal + tax + deliveryFee
      if (total > BigInt(Number.MAX_SAFE_INTEGER))
        throw new AppException('ORDER_TOTAL_LIMIT', 'Order amount exceeds the supported limit', 422)
      const publicId = randomUUID()
      const credential = identityHash(`order-access:${publicId}:${ownerHash}`, secret)
      await trx.table('orders').insert({
        public_id: publicId,
        order_no: `ORDER${publicId.replaceAll('-', '').toUpperCase()}`,
        user_id: 'userId' in identity ? identity.userId : null,
        access_token_hash: sha256(credential),
        contact_snapshot: encodeJson(data.contact),
        shipping_snapshot: encodeJson({
          ...data.shipping,
          district: district ?? areaPath[0]?.name,
          areaPath,
        }),
        delivery_snapshot: encodeJson({
          zoneId: zone.id,
          name: zone.name,
          minDays: zone.min_days,
          maxDays: zone.max_days,
          fee: deliveryFee.toString(),
        }),
        payment_instructions_snapshot: encodeJson(decodeJson(method.instructions)),
        currency: 'BDT',
        subtotal: subtotal.toString(),
        discount: '0',
        delivery_fee: deliveryFee.toString(),
        tax: tax.toString(),
        total: total.toString(),
        status: 'pending_confirmation',
        payment_status: method.kind === 'cod' ? 'unpaid' : 'pending',
        reservation_expires_at: databaseDate(expiresAt),
        reservation_policy_snapshot: encodeJson(policy),
        placed_at: databaseDate(now),
      })
      const order = await trx.from('orders').where('public_id', publicId).firstOrFail()
      const deductAtPlacement = method.kind === 'cod'
      const actor =
        'userId' in identity
          ? { type: 'customer' as const, id: identity.userId }
          : { type: 'system' as const, action: 'guest_checkout' }
      for (const line of lines) {
        await trx.table('order_items').insert({ ...line, order_id: order.id })
        await trx.table('inventory_reservations').insert({
          order_id: order.id,
          variant_id: line.variant_id,
          quantity: line.quantity,
          expires_at: databaseDate(expiresAt),
          status: deductAtPlacement ? 'consumed' : 'active',
          released_at: deductAtPlacement ? databaseDate(now) : null,
        })
        const variant = trx.from('product_variants').where('id', Number(line.variant_id))
        if (deductAtPlacement) {
          await variant.decrement('stock_qty', Number(line.quantity))
          await trx.table('inventory_movements').insert({
            variant_id: line.variant_id,
            order_id: order.id,
            change_qty: -Number(line.quantity),
            reason: 'sale',
            operation_key: `sale:${order.id}:${line.variant_id}`,
            ...actorColumns(actor),
          })
        } else {
          await variant.increment('reserved_qty', Number(line.quantity))
        }
      }
      await trx.table('payments').insert({
        order_id: order.id,
        method_id: method.id,
        method_snapshot: encodeJson({
          code: method.code,
          kind: method.kind,
          instructions: decodeJson(method.instructions),
        }),
        amount: total.toString(),
        status: method.kind === 'cod' ? 'unpaid' : 'pending',
      })
      await history(trx, order.id, null, 'pending_confirmation', actor)
      await trx
        .from('checkout_idempotency')
        .where('id', claim.id)
        .update({ order_id: order.id, updated_at: databaseDate(now) })
      return order
    })
    return {
      order: {
        ...result,
        subtotal: String(result.subtotal),
        discount: String(result.discount),
        delivery_fee: String(result.delivery_fee),
        tax: String(result.tax),
        total: String(result.total),
      },
      accessCredential: identityHash(`order-access:${result.public_id}:${ownerHash}`, secret),
    }
  }
}

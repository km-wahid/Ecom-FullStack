import vine from '@vinejs/vine'
import { orderPhone } from './commerce.js'
export { checkoutValidator as placeOrderValidator } from './commerce.js'
const id = () => vine.number().positive().withoutDecimals().max(2147483647)
const credential = () =>
  vine
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional()
const reference = () =>
  vine
    .string()
    .trim()
    .regex(
      /^(?:[Oo][Rr][Dd][Ee][Rr][a-fA-F0-9]{32}|(?:[Cc][Ss]-)?[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12})$/
    )
export const trackOrderValidator = vine.create({
  orderId: reference(),
  phone: orderPhone(),
})
export const claimOrderValidator = vine.create({
  orderId: reference(),
  accessCredential: vine
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .meta({ writeOnly: true }),
})
export const orderAccessValidator = vine.create({
  params: vine.object({ publicId: reference() }),
})
export const cancelOrderValidator = vine.create({
  params: vine.object({ publicId: reference() }),
  reason: vine.string().trim().minLength(1).maxLength(1000),
})
const listFields = {
  page: vine.number().withoutDecimals().min(1).max(100000).optional(),
  perPage: vine.number().withoutDecimals().min(1).max(100).optional(),
  status: vine
    .enum([
      'pending_confirmation',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'delivery_failed',
    ])
    .optional(),
}
export const orderListValidator = vine.create({ ...listFields, phone: orderPhone().optional() })
export const adminOrderListValidator = vine.create({
  ...listFields,
  q: vine.string().trim().minLength(1).maxLength(100).optional(),
  from: vine.date({ formats: ['YYYY-MM-DD'] }).optional(),
  to: vine.date({ formats: ['YYYY-MM-DD'] }).optional(),
})
export const adminOrderIdValidator = vine.create({ params: vine.object({ id: id() }) })
export const adminOrderActionValidator = vine.create({
  params: vine.object({ id: id() }),
  note: vine.string().trim().minLength(1).maxLength(1000),
})

export const adminOrderStatusValidator = vine.create({
  params: vine.object({ id: id() }),
  status: vine.enum(['confirmed', 'shipping', 'delivered', 'cancelled']),
  note: vine.string().trim().minLength(1).maxLength(1000).optional(),
})
export const orderHeadersValidator = vine.create({
  headers: vine.object({ 'x-order-token': credential() }),
})

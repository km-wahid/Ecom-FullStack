import vine from '@vinejs/vine'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const quantity = () => vine.number().withoutDecimals().min(1).max(2147483647)
export const cartAddValidator = vine.create({ variantId: id(), quantity: quantity() })
export const cartUpdateValidator = vine.create({
  params: vine.object({ id: id() }),
  quantity: quantity(),
})
export const wishlistAddValidator = vine.create({ productId: id() })
export const savedProductsValidator = vine.create({
  productIds: vine.array(id()).maxLength(100).distinct(),
})
export const recentProductsValidator = vine.create({
  productIds: vine.array(id()).maxLength(20).distinct(),
})

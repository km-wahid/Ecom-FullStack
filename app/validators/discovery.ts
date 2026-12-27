import vine from '@vinejs/vine'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const relationParams = () =>
  vine.object({ id: id(), kind: vine.enum(['related', 'frequently_bought_together']) })
export const relationshipsValidator = vine.create({
  params: relationParams(),
  productIds: vine.array(id()).maxLength(20).distinct(),
})
export const relationshipIdValidator = vine.create({ params: relationParams() })
export const searchValidator = vine.create({
  q: vine.string().trim().minLength(1).maxLength(120),
  page: id().max(100000).optional(),
  perPage: id().max(100).optional(),
  consent: vine.boolean().optional(),
  eventId: vine.string().uuid().optional(),
})
export const searchMetricsValidator = vine.create({ days: id().max(90).optional() })

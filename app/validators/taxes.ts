import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const text = () => vine.string().trim().minLength(1).maxLength(120)
const date = () => vine.date({ formats: ['iso8601'] }).meta({ type: 'string', format: 'date-time' })
const fields = () => ({
  name: text(),
  rateBps: vine.number().withoutDecimals().min(0).max(10000),
  inclusive: vine.boolean().optional(),
  startsAt: date(),
  endsAt: date()
    .nullable()
    .optional()
    .meta({ type: ['string', 'null'], format: 'date-time' }),
  isActive: vine.boolean().optional(),
})
export const taxClassCreateValidator = vine.create({
  name: text(),
  code: text()
    .maxLength(40)
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9_-]*$/),
})
export const taxClassUpdateValidator = vine.create({
  params: vine.object({ id: id() }),
  name: text().optional(),
  code: text()
    .maxLength(40)
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9_-]*$/)
    .optional(),
})
export const taxRateCreateValidator = vine.create({
  ...fields(),
  params: vine.object({ id: id() }),
})
export const taxRateUpdateValidator = vine.create({
  ...vine.object(fields()).partial().getProperties(),
  params: vine.object({ id: id(), rateId: id() }),
})
export const taxRateIdValidator = vine.create({ params: vine.object({ id: id(), rateId: id() }) })
export const taxRateListValidator = vine.create({
  params: vine.object({ id: id() }),
  page: id().max(100000).optional(),
  perPage: id().max(100).optional(),
})
export type NewTaxClass = Infer<typeof taxClassCreateValidator>
export type NewTaxRate = Omit<Infer<typeof taxRateCreateValidator>, 'params'>

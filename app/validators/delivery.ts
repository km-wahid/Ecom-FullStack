import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const text = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const page = () => ({ page: id().max(100000).optional(), perPage: id().max(100).optional() })
const phone = () =>
  text(20)
    .regex(/^(?:\+8801|01)[3-9]\d{8}$/)
    .transform((value) => (value.startsWith('01') ? `+88${value}` : value))
const address = () => ({
  label: text(60),
  recipientName: text(120),
  phone: phone(),
  areaId: id(),
  addressLine: text(1000).minLength(5),
  landmark: text(250).nullable().optional(),
  postalCode: text(20).nullable().optional(),
  isDefault: vine.boolean().optional(),
})
const area = () => ({
  name: text(120),
  code: text(40)
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9_-]*$/),
  kind: vine.enum(['division', 'district', 'upazila', 'area']),
  parentId: id().nullable().optional(),
  isActive: vine.boolean().optional(),
})
const money = () => vine.string().regex(/^(?:0|[1-9]\d{0,15})$/)
const zone = () => ({
  name: text(120),
  fee: money(),
  freeDeliveryThreshold: money().nullable().optional(),
  minDays: vine.number().withoutDecimals().min(0).max(365),
  maxDays: vine.number().withoutDecimals().min(0).max(365),
  codAvailable: vine.boolean().optional(),
  isActive: vine.boolean().optional(),
})
export const addressCreateValidator = vine.create(address())
export const addressUpdateValidator = vine.create({
  ...vine.object(address()).partial().getProperties(),
  params: vine.object({ id: id() }),
})
export const areaListValidator = vine.create({
  ...page(),
  parentId: id().nullable().optional(),
  q: text(120).optional(),
})
export const deliveryOptionsValidator = vine.create({ areaId: id() })
export const areaCreateValidator = vine.create(area())
export const areaUpdateValidator = vine.create({
  ...vine.object(area()).partial().getProperties(),
  params: vine.object({ id: id() }),
})
export const zoneCreateValidator = vine.create(zone())
export const zoneUpdateValidator = vine.create({
  ...vine.object(zone()).partial().getProperties(),
  params: vine.object({ id: id() }),
})
export const zoneAreasValidator = vine.create({
  params: vine.object({ id: id() }),
  areaIds: vine.array(id()).maxLength(500).distinct(),
})
export const quoteValidator = vine.create({
  addressId: id().optional(),
  areaId: id().optional(),
  zoneId: id().optional(),
})
export type NewAddress = Infer<typeof addressCreateValidator>
export type NewArea = Infer<typeof areaCreateValidator>
export type NewZone = Infer<typeof zoneCreateValidator>
export type AreaFilters = Infer<typeof areaListValidator>

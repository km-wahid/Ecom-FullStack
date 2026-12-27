import vine from '@vinejs/vine'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const text = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const slug = () =>
  text(120)
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const params = () => vine.object({ id: id() })
const ids = (max = 200) => vine.array(id()).maxLength(max).distinct()
const date = () =>
  vine
    .date({ formats: ['iso8601'] })
    .nullable()
    .optional()
    .meta({ type: ['string', 'null'], format: 'date-time' })
export const imageUploadValidator = vine.create({
  params: params(),
  image: vine
    .file({ size: '5mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })
    .meta({ type: 'string', format: 'binary' }),
  altText: text(250),
  variantId: id().nullable().optional(),
})
export const imageIdValidator = vine.create({ params: vine.object({ id: id(), imageId: id() }) })
export const imageUpdateValidator = vine.create({
  params: vine.object({ id: id(), imageId: id() }),
  altText: text(250).optional(),
  variantId: id().nullable().optional(),
})
export const imageOrderValidator = vine.create({ params: params(), imageIds: ids(20) })
export const attributeCreateValidator = vine.create({ name: text(120), slug: slug() })
export const attributeUpdateValidator = vine.create({
  params: params(),
  name: text(120).optional(),
  slug: slug().optional(),
})
export const valueCreateValidator = vine.create({ params: params(), value: text(120) })
export const valueIdValidator = vine.create({ params: vine.object({ id: id(), valueId: id() }) })
export const valueUpdateValidator = vine.create({
  params: vine.object({ id: id(), valueId: id() }),
  value: text(120),
})
export const valueOrderValidator = vine.create({ params: params(), valueIds: ids() })
export const productAttributesValidator = vine.create({ params: params(), valueIds: ids() })
export const variantAttributesValidator = vine.create({
  params: vine.object({ id: id(), variantId: id() }),
  valueIds: ids(20),
})
const collection = () => ({
  name: text(150),
  slug: slug(),
  description: text(10000).nullable().optional(),
  isActive: vine.boolean().optional(),
  startsAt: date(),
  endsAt: date(),
})
export const collectionCreateValidator = vine.create(collection())
export const collectionUpdateValidator = vine.create({
  ...vine.object(collection()).partial().getProperties(),
  params: params(),
})
export const collectionProductsValidator = vine.create({ params: params(), productIds: ids() })

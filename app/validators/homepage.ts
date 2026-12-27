import vine from '@vinejs/vine'

const params = () => vine.object({ slot: vine.number().withoutDecimals().min(1).max(6) })

export const heroSlotValidator = vine.create({ params: params() })
export const heroUpdateValidator = vine.create({
  params: params(),
  title: vine.string().trim().minLength(1).maxLength(180),
  linkUrl: vine
    .string()
    .trim()
    .maxLength(2048)
    .regex(
      /^\/(?:shop|search|products\/[a-z0-9-]+|categories\/[a-z0-9-]+|collections(?:\/[a-z0-9-]+)?)(?:\?[^\s\\]*)?$/
    ),
  image: vine
    .file({ size: '5mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })
    .meta({ type: 'string', format: 'binary' })
    .optional(),
})

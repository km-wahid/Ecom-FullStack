import vine from '@vinejs/vine'

export const documentationAssetValidator = vine.create({
  params: vine.object({ file: vine.enum(['swagger-ui.css', 'swagger-ui-bundle.js']) }),
})

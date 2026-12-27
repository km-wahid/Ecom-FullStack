import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/merchandising'
import ImagesService from './images_service.js'
import ImageTransformer from './image_transformer.js'
export default class ImagesController {
  private images = new ImagesService()
  async store({ request, serialize, response }: HttpContext) {
    const { params, image, altText, variantId } = await request.validateUsing(
      validators.imageUploadValidator
    )
    return response.created(
      await serialize({
        image: ImageTransformer.transform(
          await this.images.upload(params.id, image, altText, variantId)
        ),
      })
    )
  }
  async update({ request, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.imageUpdateValidator)
    return serialize({
      image: ImageTransformer.transform(await this.images.update(params.id, params.imageId, input)),
    })
  }
  async order({ request, serialize }: HttpContext) {
    const { params, imageIds } = await request.validateUsing(validators.imageOrderValidator)
    return serialize({
      images: ImageTransformer.transform(await this.images.reorder(params.id, imageIds)),
    })
  }
  async destroy({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(validators.imageIdValidator)
    await this.images.remove(params.id, params.imageId)
    return response.noContent()
  }
  async content({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(validators.imageIdValidator)
    const file = await this.images.content(params.id, params.imageId)
    response
      .header('Content-Type', file.mime)
      .header('X-Content-Type-Options', 'nosniff')
      .header('Cache-Control', 'no-store')
    return response.download(file.path)
  }
  async preview({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(validators.imageIdValidator)
    const file = await this.images.content(params.id, params.imageId, true)
    response
      .header('Content-Type', file.mime)
      .header('X-Content-Type-Options', 'nosniff')
      .header('Cache-Control', 'no-store')
    return response.download(file.path)
  }
}

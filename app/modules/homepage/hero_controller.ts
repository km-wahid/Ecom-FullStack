import type { HttpContext } from '@adonisjs/core/http'
import { heroSlotValidator, heroUpdateValidator } from '#validators/homepage'
import { readPublicCatalog } from '#modules/catalog/public_catalog_cache'
import HeroService from './hero_service.js'
import { heroSlides } from './hero_transformer.js'

export default class HeroController {
  private hero = new HeroService()

  private async slides() {
    return { data: { slides: heroSlides(await this.hero.list()) } }
  }

  index() {
    return readPublicCatalog('hero', 'slides', () => this.slides())
  }

  async update({ request }: HttpContext) {
    const { params, title, linkUrl, image } = await request.validateUsing(heroUpdateValidator)
    await this.hero.save(params.slot, title, linkUrl, image)
    return this.slides()
  }

  async image({ request, response }: HttpContext) {
    const { params } = await request.validateUsing(heroSlotValidator)
    const { path, mime } = await this.hero.image(params.slot)
    response.header('Content-Type', mime).header('X-Content-Type-Options', 'nosniff')
    return response.download(path)
  }
}

import { randomUUID } from 'node:crypto'
import { mkdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'
import Banner from '#models/banner'
import AppException from '#exceptions/app_exception'
import { invalidatePublicCatalog } from '#modules/catalog/public_catalog_cache'
import { checkedImageType, imageDirectory } from '#modules/catalog/images_service'

const position = 'storefront-hero'
const keyPattern = /^[a-f0-9-]{36}\.(jpg|png|webp)$/
const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
const directory = () => join(imageDirectory(), 'hero')

async function removeImage(key: string) {
  if (!keyPattern.test(key)) return
  await unlink(join(directory(), key)).catch((error) => {
    if (error.code !== 'ENOENT') logger.warn({ err: error }, 'Could not clean up hero image')
  })
}

export default class HeroService {
  list() {
    return Banner.query().where({ position, isActive: true }).orderBy('id', 'desc')
  }

  async save(slot: number, title: string, linkUrl: string, image?: MultipartFile) {
    let key: string | undefined
    if (image) {
      const extension = await checkedImageType(image)
      key = `${randomUUID()}.${extension}`
      await mkdir(directory(), { recursive: true, mode: 0o700 })
      await image.move(directory(), { name: key, overwrite: false })
    }
    let replaced: string | undefined
    try {
      await db.transaction(async (trx) => {
        // Serialize slot creation because the existing banner schema has no unique slot index.
        if (trx.dialect.name === 'postgres')
          await trx.rawQuery('LOCK TABLE banners IN SHARE ROW EXCLUSIVE MODE')
        const matching = { position, sortOrder: slot }
        const banner = await Banner.query({ client: trx })
          .where(matching)
          .orderBy('id', 'desc')
          .first()
        if (key && banner?.imageKey) replaced = banner.imageKey
        const values = {
          ...matching,
          title,
          linkUrl,
          isActive: true,
          imageKey: key ?? banner?.imageKey ?? '',
        }
        if (banner) await banner.merge(values).save()
        else await Banner.create(values, { client: trx })
      })
    } catch (error) {
      if (key) await removeImage(key)
      throw error
    }
    await invalidatePublicCatalog('hero')
    if (replaced) await removeImage(replaced)
  }

  async image(slot: number) {
    const banner = await Banner.query()
      .where({ position, sortOrder: slot, isActive: true })
      .orderBy('id', 'desc')
      .first()
    const key = banner?.imageKey ?? ''
    const match = key.match(keyPattern)
    if (!match) throw new AppException('HERO_IMAGE_NOT_FOUND', 'Hero image not found', 404)
    const path = join(directory(), key)
    const file = await stat(path).catch(() => null)
    if (!file?.isFile()) throw new AppException('HERO_IMAGE_NOT_FOUND', 'Hero image not found', 404)
    return { path, mime: types[match[1] as keyof typeof types] }
  }
}

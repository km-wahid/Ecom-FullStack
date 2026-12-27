import { randomUUID } from 'node:crypto'
import { mkdir, open, stat, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import db from '@adonisjs/lucid/services/db'
import Product from '#models/product'
import ProductImage from '#models/product_image'
import ProductVariant from '#models/product_variant'
import AppException from '#exceptions/app_exception'
import ProductsService from './products_service.js'

export const imageDirectory = () =>
  resolve(app.makePath('.'), env.get('PRODUCT_UPLOAD_DIRECTORY', 'storage/uploads/products'))
const mimeTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}
export async function detectImageExtension(path: string, expectedSize?: number) {
  const handle = await open(path, 'r')
  let bytes: Buffer
  try {
    const info = await handle.stat()
    if (
      info.size === 0 ||
      info.size > 5 * 1024 * 1024 ||
      (expectedSize !== undefined && info.size !== expectedSize)
    )
      throw new AppException('INVALID_IMAGE', 'Invalid image size', 422)
    const header = Buffer.alloc(33)
    const { bytesRead } = await handle.read(header, 0, header.length, 0)
    bytes = header.subarray(0, bytesRead)
  } finally {
    await handle.close()
  }
  let extension: string | undefined
  if (
    bytes.length >= 33 &&
    bytes.readUInt32BE(8) === 13 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    bytes.toString('latin1', 12, 16) === 'IHDR'
  )
    extension = 'png'
  if (bytes.length >= 16 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    extension = 'jpg'
  if (
    bytes.length > 20 &&
    bytes.toString('latin1', 0, 4) === 'RIFF' &&
    bytes.toString('latin1', 8, 12) === 'WEBP' &&
    ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('latin1', 12, 16))
  )
    extension = 'webp'
  return extension
}

// Bodyparser can fall back to the supplied filename. Require the image signature as well.
export async function checkedImageType(file: MultipartFile) {
  file.validate()
  if (!file.isValid || !file.tmpPath || file.size > 5 * 1024 * 1024 || file.size === 0)
    throw new AppException('INVALID_IMAGE', 'Upload a JPEG, PNG or WebP image of at most 5 MB', 422)
  const extension = await detectImageExtension(file.tmpPath, file.size)
  if (
    !extension ||
    file.type !== 'image' ||
    `${file.type}/${file.subtype}` !== mimeTypes[extension]
  )
    throw new AppException(
      'INVALID_IMAGE_TYPE',
      'File content must be JPEG, PNG or WebP and match its detected MIME type',
      422
    )
  return extension
}
export default class ImagesService {
  private async product(id: number, trx: Parameters<typeof Product.query>[0]) {
    const product = await Product.query(trx)
      .where('id', id)
      .whereNull('deleted_at')
      .forUpdate()
      .first()
    if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    return product
  }
  private async variant(
    productId: number,
    variantId: number | null | undefined,
    trx: Parameters<typeof ProductVariant.query>[0]
  ) {
    if (
      variantId &&
      !(await ProductVariant.query(trx)
        .where('id', variantId)
        .where('product_id', productId)
        .whereNull('deleted_at')
        .first())
    )
      throw new AppException('VARIANT_NOT_FOUND', 'Variant not found', 404)
  }
  async upload(productId: number, file: MultipartFile, altText: string, variantId?: number | null) {
    const extension = await checkedImageType(file)
    const key = `${randomUUID()}.${extension}`
    await mkdir(imageDirectory(), { recursive: true, mode: 0o700 })
    await file.move(imageDirectory(), { name: key, overwrite: false })
    try {
      return await db.transaction(async (trx) => {
        await this.product(productId, { client: trx })
        await this.variant(productId, variantId, { client: trx })
        const images = await ProductImage.query({ client: trx }).where('product_id', productId)
        if (images.length >= 20)
          throw new AppException('IMAGE_LIMIT', 'A product supports at most 20 images', 422)
        return ProductImage.create(
          {
            productId,
            variantId: variantId ?? null,
            objectKey: key,
            altText,
            sortOrder: images.length,
          },
          { client: trx }
        )
      })
    } catch (error) {
      await unlink(join(imageDirectory(), key))
      throw error
    }
  }
  async update(
    productId: number,
    id: number,
    input: { altText?: string; variantId?: number | null }
  ) {
    return db.transaction(async (trx) => {
      await this.product(productId, { client: trx })
      await this.variant(productId, input.variantId, { client: trx })
      const image = await ProductImage.query({ client: trx })
        .where('product_id', productId)
        .where('id', id)
        .first()
      if (!image) throw new AppException('IMAGE_NOT_FOUND', 'Image not found', 404)
      return image.merge(input).save()
    })
  }
  async reorder(productId: number, ids: number[]) {
    return db.transaction(async (trx) => {
      await this.product(productId, { client: trx })
      const images = await ProductImage.query({ client: trx }).where('product_id', productId)
      if (
        ids.length !== images.length ||
        new Set(ids).size !== ids.length ||
        images.some((image) => !ids.includes(image.id))
      )
        throw new AppException('INVALID_IMAGE_ORDER', 'Supply every image ID exactly once', 422)
      for (const image of images) await image.merge({ sortOrder: ids.indexOf(image.id) }).save()
      return images.sort((a, b) => a.sortOrder - b.sortOrder)
    })
  }
  async remove(productId: number, id: number) {
    const key = await db.transaction(async (trx) => {
      await this.product(productId, { client: trx })
      const images = await ProductImage.query({ client: trx })
        .where('product_id', productId)
        .orderBy('sort_order')
        .orderBy('id')
      const image = images.find((row) => row.id === id)
      if (!image) throw new AppException('IMAGE_NOT_FOUND', 'Image not found', 404)
      await image.delete()
      for (const [index, row] of images.filter((entry) => entry.id !== id).entries())
        await row.merge({ sortOrder: index }).save()
      return image.objectKey
    })
    await unlink(this.path(key)).catch((error) => {
      if (error.code !== 'ENOENT') throw error
    })
  }
  private path(key: string) {
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key))
      throw new AppException('IMAGE_NOT_FOUND', 'Image not found', 404)
    return join(imageDirectory(), key)
  }
  async content(productId: number, id: number, admin = false) {
    if (
      !admin &&
      !(await new ProductsService().publicQuery().where('products.id', productId).first())
    )
      throw new AppException('IMAGE_NOT_FOUND', 'Image not found', 404)
    const image = await ProductImage.query().where('product_id', productId).where('id', id).first()
    if (!image) throw new AppException('IMAGE_NOT_FOUND', 'Image not found', 404)
    const path = this.path(image.objectKey)
    await stat(path).catch(() => {
      throw new AppException('IMAGE_NOT_FOUND', 'Image not found', 404)
    })
    return { path, mime: mimeTypes[image.objectKey.split('.').pop()!] }
  }
}

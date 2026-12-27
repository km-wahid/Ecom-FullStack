import { test } from '@japa/runner'
import { MultipartFileFactory } from '@adonisjs/bodyparser/factories'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import ImagesService, { checkedImageType } from '../../app/modules/catalog/images_service.js'
import {
  imageUploadValidator,
  imageOrderValidator,
  variantAttributesValidator,
} from '#validators/merchandising'
import { cartAddValidator, recentProductsValidator } from '#validators/shopping'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aNC0AAAAASUVORK5CYII=',
  'base64'
)
test('uploads require image bytes, detected MIME, bounded size and a valid multipart file', async ({
  assert,
}) => {
  const directory = await mkdtemp(join(tmpdir(), 'chinashop-mime-'))
  async function file(bytes: Buffer, subtype = 'png', extname = 'png') {
    const path = join(directory, `${Math.random()}.upload`)
    await writeFile(path, bytes)
    const upload = new MultipartFileFactory()
      .merge({ clientName: 'untrusted.jpg', size: bytes.length, extname, type: 'image', subtype })
      .create({ size: '5mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })
    upload.tmpPath = path
    upload.state = 'consumed'
    return upload
  }
  try {
    const valid = await file(png)
    assert.equal(await checkedImageType(valid), 'png')
    const accepted = await imageUploadValidator.validate({
      params: { id: 1 },
      image: valid,
      altText: ' Product photo ',
      stockQty: 999,
    })
    assert.equal(accepted.altText, 'Product photo')
    assert.notProperty(accepted, 'stockQty')
    await assert.rejects(() =>
      imageUploadValidator.validate({ params: { id: 1 }, altText: 'Missing' })
    )
    const spoof = await file(Buffer.from('<html>' + 'x'.repeat(5000)), 'jpeg', 'jpg')
    await assert.rejects(
      () => checkedImageType(spoof),
      'File content must be JPEG, PNG or WebP and match its detected MIME type'
    )
    const mismatch = await file(png, 'jpeg', 'jpg')
    await assert.rejects(() => checkedImageType(mismatch))
    const truncatedJpeg = await file(Buffer.from([0xff, 0xd8, 0xff]), 'jpeg', 'jpg')
    await assert.rejects(
      () => new ImagesService().upload(1, truncatedJpeg, 'Truncated photo'),
      'File content must be JPEG, PNG or WebP and match its detected MIME type'
    )
    const truncatedPng = await file(png.subarray(0, 16))
    await assert.rejects(() => checkedImageType(truncatedPng))
    const truncatedWebp = await file(Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 '), 'webp', 'webp')
    await assert.rejects(() => checkedImageType(truncatedWebp))
    const svg = await file(
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      'svg+xml',
      'svg'
    )
    await assert.rejects(() => checkedImageType(svg))
    const oversized = await file(Buffer.alloc(5 * 1024 * 1024 + 1))
    await assert.rejects(() => checkedImageType(oversized))
    const empty = await file(Buffer.alloc(0))
    await assert.rejects(() => checkedImageType(empty))
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
test('ordering, shopping and saved-history validators reject duplicates and unbounded input', async ({
  assert,
}) => {
  await assert.rejects(() => imageOrderValidator.validate({ params: { id: 1 }, imageIds: [1, 1] }))
  await assert.rejects(() =>
    variantAttributesValidator.validate({ params: { id: 1, variantId: 2 }, valueIds: [1, 1] })
  )
  await assert.rejects(() => cartAddValidator.validate({ variantId: 1, quantity: 0 }))
  await assert.rejects(() =>
    recentProductsValidator.validate({ productIds: Array.from({ length: 21 }, (_, i) => i + 1) })
  )
  const input = await cartAddValidator.validate({
    variantId: 1,
    quantity: 2,
    price: '1',
    userId: 99,
  })
  assert.deepEqual(input, { variantId: 1, quantity: 2 })
})

test('real multipart parsing detects image content and rejects a MIME-spoofed filename', async ({
  assert,
}) => {
  const { BodyParserMiddlewareFactory } = await import('@adonisjs/bodyparser/factories')
  const { default: testUtils } = await import('@adonisjs/core/services/test_utils')
  await testUtils.boot()
  async function parse(bytes: Buffer, filename: string, mime: string) {
    const ctx = await testUtils.createHttpContext()
    const boundary = 'chinashop-upload-test-boundary'
    const body = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="altText"\r\n\r\nProduct photo\r\n--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`
      ),
      bytes,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ])
    ctx.params = { id: 1 }
    ctx.request.request.method = 'POST'
    ctx.request.request.headers['content-type'] = `multipart/form-data; boundary=${boundary}`
    ctx.request.request.headers['content-length'] = String(body.length)
    const parser = new BodyParserMiddlewareFactory()
      .merge({ multipart: { autoProcess: true, limit: '6mb' } })
      .create()
    const processing = parser.handle(ctx, async () => {})
    ctx.request.request.complete = true
    ctx.request.request.push(body)
    ctx.request.request.push(null)
    await processing
    return ctx
  }
  const genuine = await parse(png, 'image.jpg', 'image/jpeg')
  const image = genuine.request.file('image')!
  try {
    const validated = await genuine.request.validateUsing(imageUploadValidator)
    assert.equal(validated.image.type, 'image')
    assert.equal(validated.image.subtype, 'png')
    assert.equal(await checkedImageType(image), 'png')
  } finally {
    if (image.tmpPath) await rm(image.tmpPath, { force: true })
  }
  const fake = await parse(Buffer.from('<html>' + 'x'.repeat(5000)), 'image.jpg', 'image/jpeg')
  const fakeImage = fake.request.file('image')!
  try {
    await assert.rejects(async () => {
      const validated = await fake.request.validateUsing(imageUploadValidator)
      await checkedImageType(validated.image)
    })
  } finally {
    if (fakeImage.tmpPath) await rm(fakeImage.tmpPath, { force: true })
  }
})

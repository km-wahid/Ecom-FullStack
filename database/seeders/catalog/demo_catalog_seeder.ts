import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { copyFile, mkdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import app from '@adonisjs/core/services/app'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import Brand from '#models/brand'
import Category from '#models/category'
import Collection from '#models/collection'
import CollectionProduct from '#models/collection_product'
import InventoryMovement from '#models/inventory_movement'
import Product from '#models/product'
import ProductImage from '#models/product_image'
import ProductVariant from '#models/product_variant'
import { detectImageExtension, imageDirectory } from '#modules/catalog/images_service'
import fixtures from './data/demo_products.json' with { type: 'json' }

export async function seedDemoCatalog() {
  const assets = await Promise.all(
    fixtures.map(async (item) => {
      const path = app.makePath('database/seeders/catalog/images', item.image)
      const extension = await detectImageExtension(path)
      if (!extension || !item.image.endsWith('.' + extension))
        throw new Error(`Invalid catalog photo: ${item.image}`)
      return { path, extension }
    })
  )
  const directory = imageDirectory()
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const written: string[] = []
  try {
    await db.transaction(async (trx) => {
      const brand = await Brand.firstOrCreate(
        { slug: 'demo-chinashop' },
        { name: 'ChinaShop', isActive: true },
        { client: trx }
      )
      if (brand.name === 'Demo ChinaShop') {
        brand.name = 'ChinaShop'
        await brand.save()
      }
      const categories = [
        { slug: 'demo-electronics', name: 'Electronics' },
        { slug: 'demo-home-living', name: 'Home & Living' },
        { slug: 'demo-accessories', name: 'Accessories' },
      ]
      const categoryIds: number[] = []
      for (const [index, category] of categories.entries()) {
        const row = await Category.firstOrCreate(
          { slug: category.slug },
          { name: category.name, isVisible: true, sortOrder: index },
          { client: trx }
        )
        if (row.name === `Demo ${category.name}`) {
          row.name = category.name
          await row.save()
        }
        categoryIds.push(row.id)
      }
      const collection = await Collection.firstOrCreate(
        { slug: 'demo-store-picks' },
        {
          name: 'ChinaShop Essentials',
          description: 'Practical everyday finds for your home, desk, and travels.',
          isActive: true,
        },
        { client: trx }
      )
      if (collection.name === 'Demo Store Picks') collection.name = 'ChinaShop Essentials'
      if (collection.description === 'Sample products for frontend development.')
        collection.description = 'Practical everyday finds for your home, desk, and travels.'
      if (collection.$isDirty) await collection.save()
      for (const [index, item] of fixtures.entries()) {
        const product = await Product.firstOrCreate(
          { slug: item.slug },
          {
            name: item.name,
            summary: item.summary,
            description: item.description,
            categoryId: categoryIds[item.category],
            brandId: brand.id,
            status: 'published',
            publishedAt: DateTime.utc(),
            keywords: item.name.toLowerCase(),
          },
          { client: trx }
        )
        if (product.name === `Demo ${item.name}`) product.name = item.name
        if (product.keywords === `demo ${item.name.toLowerCase()}`)
          product.keywords = item.name.toLowerCase()
        if (
          !product.summary ||
          product.summary === 'Sample listing for API and storefront development.'
        )
          product.summary = item.summary
        if (
          !product.description ||
          product.description === 'Demonstration product. Prices are stored in integer poisha.'
        )
          product.description = item.description
        if (product.$isDirty) await product.save()

        const hasImage = await ProductImage.query({ client: trx })
          .where('product_id', product.id)
          .first()
        if (!hasImage) {
          const asset = assets[index]
          const objectKey = `${randomUUID()}.${asset.extension}`
          const target = join(directory, objectKey)
          await copyFile(asset.path, target, constants.COPYFILE_EXCL)
          written.push(target)
          await ProductImage.create(
            { productId: product.id, variantId: null, objectKey, altText: item.alt, sortOrder: 0 },
            { client: trx }
          )
        }
        const sku = `DEMO-${index + 1}-DEFAULT`
        const existing = await ProductVariant.query({ client: trx }).where('sku', sku).first()
        if (!existing) {
          const variant = await ProductVariant.create(
            {
              productId: product.id,
              sku,
              optionSignature: 'default',
              price: String(item.price),
              stockQty: 25,
              reservedQty: 0,
              minPurchaseQty: 1,
              lowStockThreshold: 5,
              isActive: true,
            },
            { client: trx }
          )
          await InventoryMovement.create(
            {
              variantId: variant.id,
              changeQty: 25,
              reason: 'restock',
              operationKey: `demo-seed:${sku}:initial-stock`,
              actorType: 'system',
              systemAction: 'demo_seed',
              note: 'Initial demo inventory',
            },
            { client: trx }
          )
        }
        await CollectionProduct.firstOrCreate(
          { collectionId: collection.id, productId: product.id },
          { sortOrder: index },
          { client: trx }
        )
      }
    })
  } catch (error) {
    await Promise.allSettled(written.map((path) => unlink(path)))
    throw error
  }
  console.log('Demo catalog seeded with descriptions and photos.')
}

export default class DemoCatalogSeeder extends BaseSeeder {
  static environment = ['development', 'test']

  async run() {
    await seedDemoCatalog()
  }
}

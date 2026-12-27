import db from '@adonisjs/lucid/services/db'
import Attribute from '#models/attribute'
import AttributeValue from '#models/attribute_value'
import Product from '#models/product'
import ProductVariant from '#models/product_variant'
import ProductAttributeValue from '#models/product_attribute_value'
import VariantAttributeValue from '#models/variant_attribute_value'
import AppException from '#exceptions/app_exception'

export default class AttributesService {
  list(page = 1, perPage = 20) {
    return Attribute.query()
      .preload('values', (values) => values.orderBy('sort_order').orderBy('id'))
      .orderBy('id')
      .paginate(page, perPage)
  }
  async create(input: { name: string; slug: string }) {
    const attribute = await Attribute.create(input)
    await attribute.load('values')
    return attribute
  }
  async update(id: number, input: { name?: string; slug?: string }) {
    const attribute = await Attribute.find(id)
    if (!attribute) throw new AppException('ATTRIBUTE_NOT_FOUND', 'Attribute not found', 404)
    await attribute.merge(input).save()
    await attribute.load('values')
    return attribute
  }
  async remove(id: number) {
    await db.transaction(async (trx) => {
      const attribute = await Attribute.query({ client: trx }).where('id', id).forUpdate().first()
      if (!attribute) throw new AppException('ATTRIBUTE_NOT_FOUND', 'Attribute not found', 404)
      if (
        (await ProductAttributeValue.query({ client: trx }).where('attribute_id', id).first()) ||
        (await VariantAttributeValue.query({ client: trx }).where('attribute_id', id).first())
      )
        throw new AppException('ATTRIBUTE_IN_USE', 'Remove product and variant assignments first')
      await AttributeValue.query({ client: trx }).where('attribute_id', id).delete()
      await attribute.delete()
    })
  }
  async value(attributeId: number, input: { value: string }, id?: number) {
    return db.transaction(async (trx) => {
      const attribute = await Attribute.query({ client: trx })
        .where('id', attributeId)
        .forUpdate()
        .first()
      if (!attribute) throw new AppException('ATTRIBUTE_NOT_FOUND', 'Attribute not found', 404)
      if (id !== undefined) {
        const value = await AttributeValue.query({ client: trx })
          .where('attribute_id', attributeId)
          .where('id', id)
          .first()
        if (!value)
          throw new AppException('ATTRIBUTE_VALUE_NOT_FOUND', 'Attribute value not found', 404)
        return value.merge(input).save()
      }
      const values = await AttributeValue.query({ client: trx }).where('attribute_id', attributeId)
      if (values.length >= 200)
        throw new AppException('VALUE_LIMIT', 'An attribute supports at most 200 values', 422)
      return AttributeValue.create(
        { ...input, attributeId, sortOrder: values.length },
        { client: trx }
      )
    })
  }
  async removeValue(attributeId: number, id: number) {
    await db.transaction(async (trx) => {
      await Attribute.query({ client: trx }).where('id', attributeId).forUpdate().first()
      const value = await AttributeValue.query({ client: trx })
        .where('attribute_id', attributeId)
        .where('id', id)
        .first()
      if (!value)
        throw new AppException('ATTRIBUTE_VALUE_NOT_FOUND', 'Attribute value not found', 404)
      if (
        (await ProductAttributeValue.query({ client: trx })
          .where('attribute_value_id', id)
          .first()) ||
        (await VariantAttributeValue.query({ client: trx }).where('attribute_value_id', id).first())
      )
        throw new AppException(
          'ATTRIBUTE_VALUE_IN_USE',
          'Remove product and variant assignments first'
        )
      await value.delete()
      const remaining = await AttributeValue.query({ client: trx })
        .where('attribute_id', attributeId)
        .orderBy('sort_order')
        .orderBy('id')
      for (const [sortOrder, remainingValue] of remaining.entries())
        await remainingValue.merge({ sortOrder }).save()
    })
  }
  async reorder(attributeId: number, ids: number[]) {
    return db.transaction(async (trx) => {
      const attribute = await Attribute.query({ client: trx })
        .where('id', attributeId)
        .forUpdate()
        .first()
      if (!attribute) throw new AppException('ATTRIBUTE_NOT_FOUND', 'Attribute not found', 404)
      const values = await AttributeValue.query({ client: trx }).where('attribute_id', attributeId)
      if (
        ids.length !== values.length ||
        new Set(ids).size !== ids.length ||
        values.some((value) => !ids.includes(value.id))
      )
        throw new AppException(
          'INVALID_VALUE_ORDER',
          'Supply every attribute value ID exactly once',
          422
        )
      for (const value of values) await value.merge({ sortOrder: ids.indexOf(value.id) }).save()
      return values.sort((a, b) => a.sortOrder - b.sortOrder)
    })
  }
  async assign(productId: number, ids: number[], variantId?: number) {
    await db.transaction(async (trx) => {
      const product = await Product.query({ client: trx })
        .where('id', productId)
        .whereNull('deleted_at')
        .forUpdate()
        .first()
      if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
      const values = ids.length
        ? await AttributeValue.query({ client: trx })
            .whereIn('id', ids)
            .orderBy('attribute_id')
            .orderBy('id')
        : []
      if (values.length !== ids.length || new Set(ids).size !== ids.length)
        throw new AppException(
          'INVALID_ATTRIBUTE_VALUES',
          'Attribute values must exist and be unique',
          422
        )
      if (variantId !== undefined) {
        const variant = await ProductVariant.query({ client: trx })
          .where('id', variantId)
          .where('product_id', productId)
          .whereNull('deleted_at')
          .forUpdate()
          .first()
        if (!variant) throw new AppException('VARIANT_NOT_FOUND', 'Variant not found', 404)
        if (variant.reservedQty > 0)
          throw new AppException(
            'STOCK_RESERVED',
            'Resolve reservations before changing variant options'
          )
        if (new Set(values.map((value) => value.attributeId)).size !== values.length)
          throw new AppException(
            'DUPLICATE_ATTRIBUTE',
            'A variant accepts one value per attribute',
            422
          )
        const declared = await ProductAttributeValue.query({ client: trx }).where(
          'product_id',
          productId
        )
        if (values.some((value) => !declared.some((row) => row.attributeValueId === value.id)))
          throw new AppException(
            'UNDECLARED_ATTRIBUTE',
            'Declare these values on the product first',
            422
          )
        const signature =
          values.map((value) => `${value.attributeId}:${value.id}`).join('|') || 'default'
        if (
          await ProductVariant.query({ client: trx })
            .where('product_id', productId)
            .where('option_signature', signature)
            .whereNot('id', variantId)
            .first()
        )
          throw new AppException(
            'VARIANT_OPTIONS_EXIST',
            'Another variant already uses these options'
          )
        await VariantAttributeValue.query({ client: trx }).where('variant_id', variantId).delete()
        for (const value of values)
          await VariantAttributeValue.create(
            { variantId, attributeId: value.attributeId, attributeValueId: value.id },
            { client: trx }
          )
        await variant.merge({ optionSignature: signature }).save()
      } else {
        const variants = await ProductVariant.query({ client: trx }).where('product_id', productId)
        const used = variants.length
          ? await VariantAttributeValue.query({ client: trx }).whereIn(
              'variant_id',
              variants.map((variant) => variant.id)
            )
          : []
        if (used.some((row) => !ids.includes(row.attributeValueId)))
          throw new AppException(
            'ATTRIBUTE_IN_USE',
            'Variant options still use a value being removed'
          )
        await ProductAttributeValue.query({ client: trx }).where('product_id', productId).delete()
        for (const value of values)
          await ProductAttributeValue.create(
            { productId, attributeId: value.attributeId, attributeValueId: value.id },
            { client: trx }
          )
      }
    })
  }
}

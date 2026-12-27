import { DateTime } from 'luxon'
import type ProductVariant from '#models/product_variant'
import AppException from '#exceptions/app_exception'

export function moneyValue(value: string) {
  if (!/^(?:0|[1-9]\d{0,15})$/.test(value) || BigInt(value) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new AppException(
      'INVALID_PRICE',
      'Money must be integer poisha within the supported range',
      422
    )
  }
  return BigInt(value)
}

export function currentPrice(variant: ProductVariant, now: DateTime = DateTime.utc()) {
  const sale =
    variant.salePrice !== null &&
    variant.salePrice !== undefined &&
    variant.saleStartsAt &&
    variant.saleEndsAt &&
    variant.saleStartsAt <= now &&
    variant.saleEndsAt > now
  return sale ? variant.salePrice! : variant.price
}

export function checkVariant(variant: ProductVariant) {
  const price = moneyValue(variant.price)
  if (
    variant.compareAtPrice !== null &&
    variant.compareAtPrice !== undefined &&
    moneyValue(variant.compareAtPrice) < price
  ) {
    throw new AppException(
      'INVALID_PRICE',
      'Compare-at price cannot be below the regular price',
      422
    )
  }
  if (variant.costPrice !== null && variant.costPrice !== undefined) moneyValue(variant.costPrice)
  if (variant.salePrice !== null && variant.salePrice !== undefined) {
    if (
      moneyValue(variant.salePrice) >= price ||
      !variant.saleStartsAt?.isValid ||
      !variant.saleEndsAt?.isValid ||
      variant.saleEndsAt <= variant.saleStartsAt
    ) {
      throw new AppException(
        'INVALID_SALE',
        'A sale requires a lower price and a valid start/end window',
        422
      )
    }
  } else if (variant.saleStartsAt || variant.saleEndsAt) {
    throw new AppException('INVALID_SALE', 'A sale window requires a sale price', 422)
  }
  if (
    variant.maxPurchaseQty !== null &&
    variant.maxPurchaseQty !== undefined &&
    variant.maxPurchaseQty < (variant.minPurchaseQty ?? 1)
  ) {
    throw new AppException(
      'INVALID_QUANTITY_LIMIT',
      'Maximum quantity cannot be below the minimum',
      422
    )
  }
}

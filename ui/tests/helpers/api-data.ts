import type {
  ProductDetail,
  Category,
  Customer,
  DeliveryArea,
  Address,
  CheckoutQuote,
  Cart,
  Review,
  SupportTicket,
  SupportMessage,
  OwnReview,
} from "../../src/lib/api/contracts.ts";
export const category: Category = {
  id: 1,
  parentId: null,
  name: "Home & living",
  slug: "home-living",
  description: "Useful pieces for your home.",
  isVisible: true,
  sortOrder: 0,
  seoTitle: null,
  seoDescription: null,
};
export const product: ProductDetail = {
  id: 1,
  name: "Everyday stoneware mug",
  slug: "everyday-stoneware-mug",
  summary: "A mug for daily use.",
  description: "A stoneware mug.",
  publishedAt: "2026-01-01T00:00:00Z",
  seoTitle: null,
  seoDescription: null,
  category,
  brand: null,
  images: [
    {
      id: 1,
      productId: 1,
      variantId: 11,
      altText: "Sand mug",
      sortOrder: 0,
      url: "/api/v1/products/1/images/1/content",
    },
    {
      id: 2,
      productId: 1,
      variantId: 12,
      altText: "Chalk mug",
      sortOrder: 1,
      url: "/api/v1/products/1/images/2/content",
    },
  ],
  attributes: [],
  variants: [
    {
      id: 11,
      sku: "MUG-SAND",
      optionSignature: "sand",
      price: "65000",
      currentPrice: "65000",
      compareAtPrice: null,
      minPurchaseQty: 2,
      maxPurchaseQty: 6,
      availableQty: 8,
      inStock: true,
      attributes: [
        {
          attributeId: 1,
          valueId: 1,
          name: "Colour",
          slug: "colour",
          value: "Sand",
        },
      ],
    },
    {
      id: 12,
      sku: "MUG-CHALK",
      optionSignature: "chalk",
      price: "69000",
      currentPrice: "69000",
      compareAtPrice: null,
      minPurchaseQty: 1,
      maxPurchaseQty: 3,
      availableQty: 5,
      inStock: true,
      attributes: [
        {
          attributeId: 1,
          valueId: 2,
          name: "Colour",
          slug: "colour",
          value: "Chalk",
        },
      ],
    },
    {
      id: 13,
      sku: "MUG-OLIVE",
      optionSignature: "olive",
      price: "65000",
      currentPrice: "65000",
      compareAtPrice: null,
      minPurchaseQty: 1,
      maxPurchaseQty: null,
      availableQty: 0,
      inStock: false,
      attributes: [
        {
          attributeId: 1,
          valueId: 3,
          name: "Colour",
          slug: "colour",
          value: "Olive",
        },
      ],
    },
  ],
};
export const customer: Customer = {
  id: 1,
  fullName: "Sample Customer",
  email: "customer@example.com",
  phone: "+8801712345678",
  emailVerifiedAt: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: null,
};
export const area: DeliveryArea = {
  id: 10,
  parentId: null,
  name: "Dhaka",
  code: "DHA",
  kind: "area",
  isActive: true,
};
export const address: Address = {
  id: 1,
  label: "Home",
  recipientName: "Sample Customer",
  phone: "+8801712345678",
  areaId: 10,
  addressLine: "House 12, Road 3",
  postalCode: null,
  isDefault: true,
  area,
};
export const review: Review = {
  id: 1,
  productId: 1,
  rating: 5,
  body: "Useful for daily tea.",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: null,
  verifiedPurchase: true,
};
export const ownReview: OwnReview = {
  ...review,
  orderItemId: 1,
  status: "approved",
};
export const ticket: SupportTicket = {
  publicId: "12345678-1234-4234-8234-123456789012",
  orderId: null,
  subject: "Product question",
  status: "open",
  closedAt: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: null,
};
export const message: SupportMessage = {
  id: 1,
  body: "Can you tell me more?",
  createdAt: "2026-01-01T00:00:00Z",
  author: "guest",
};
export const token = "a".repeat(64);
export function pagination(total: number, page = 1, perPage = 12) {
  return {
    total,
    perPage,
    currentPage: page,
    lastPage: Math.max(1, Math.ceil(total / perPage)),
    firstPage: 1,
    firstPageUrl: "",
    lastPageUrl: "",
    nextPageUrl: null,
    previousPageUrl: null,
  };
}
export function emptyCart(): Cart {
  return {
    publicId: null,
    expiresAt: null,
    items: [],
    itemCount: 0,
    subtotal: "0",
    currency: "BDT",
    canCheckout: false,
  };
}
export function quote(cart: Cart): CheckoutQuote {
  return {
    currency: "BDT",
    quotedAt: "2026-01-01T00:00:00Z",
    addressId: null,
    areaId: 10,
    zoneId: 1,
    minDeliveryDays: 2,
    maxDeliveryDays: 4,
    items: cart.items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      productName: i.productName,
      sku: i.sku,
      subtotal: i.lineTotal,
      tax: "0",
      includedTax: "0",
      total: i.lineTotal,
      taxRateBps: 0,
      taxInclusive: false,
    })),
    subtotal: cart.subtotal,
    discount: "0",
    tax: "0",
    includedTax: "0",
    deliveryFee: "6000",
    total: String(BigInt(cart.subtotal) + 6000n),
    freeDeliveryThreshold: null,
    remainingForFreeDelivery: null,
  };
}

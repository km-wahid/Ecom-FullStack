import * as mobile from '#validators/customer_mobile'
import { adminOperationPermissions } from '#modules/accounts/permission_catalog'
import { heroSlotValidator, heroUpdateValidator } from '#validators/homepage'
import * as engagement from '#validators/engagement'
import * as administration from '#validators/administration'
import * as accountSecurity from '#validators/account_security'
import * as discovery from '#validators/discovery'
import * as delivery from '#validators/delivery'
import * as taxes from '#validators/taxes'
import * as merchandising from '#validators/merchandising'
import * as shopping from '#validators/shopping'
import {
  signupValidator,
  loginValidator,
  customerLoginValidator,
  profileValidator,
  adminProfileValidator,
} from '#validators/user'
import * as catalog from '#validators/catalog'
import * as orders from '#validators/orders'
import { stockAdjustmentValidator } from '#validators/commerce'

type Schema = ReturnType<typeof signupValidator.toJSONSchema>
type Validator = { toJSONSchema(): Schema }
type Parameter = {
  name: string
  in: 'path' | 'query' | 'header'
  required: boolean
  schema: Schema
}
type ApiResponse = {
  description: string
  content?: Record<string, { schema: Schema }>
  headers?: Record<string, { description: string; schema: Schema }>
}
type Operation = {
  'operationId': string
  'tags': string[]
  'summary': string
  'description'?: string
  'parameters'?: Parameter[]
  'security': Record<string, string[]>[]
  'requestBody'?: {
    required: boolean
    content: Record<string, { schema: Schema; example?: object }>
  }
  'responses': Record<string, ApiResponse>
  'x-auth-guard'?: 'customer' | 'admin'
  'x-permission'?: string
}
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'

const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` })
const string: Schema = { type: 'string' }
const id: Schema = { type: 'integer', minimum: 1, maximum: 2147483647 }
const date: Schema = { type: ['string', 'null'], format: 'date-time' }
const text: Schema = { type: ['string', 'null'] }
const quantity: Schema = { type: 'integer', minimum: 0, maximum: 2147483647 }
const money: Schema = {
  type: 'string',
  pattern: '^(?:0|[1-9]\\d{0,15})$',
  description: 'Integer poisha encoded as a decimal string; maximum 9007199254740991.',
  examples: ['12500'],
}
const nullableMoney: Schema = { anyOf: [money, { type: 'null' }] }
const object = (
  properties: Record<string, Schema>,
  required = Object.keys(properties)
): Schema => ({ type: 'object', properties, required })
const array = (items: Schema): Schema => ({ type: 'array', items })
const envelope = (name: string, schema: Schema) => object({ data: object({ [name]: schema }) })
const json = (description: string, schema: Schema): ApiResponse => ({
  description,
  content: { 'application/json': { schema } },
})

// Vine documents accepted fields, but runtime strips unknown fields instead of rejecting them.
function acceptedInput(schema: Schema): Schema {
  const result = structuredClone(schema)
  if (result.type === 'object') result.additionalProperties = true
  if (result.properties) {
    for (const [key, value] of Object.entries(result.properties)) {
      if (typeof value === 'object') result.properties[key] = acceptedInput(value)
    }
  }
  if (result.items && !Array.isArray(result.items) && typeof result.items === 'object')
    result.items = acceptedInput(result.items)
  for (const key of ['anyOf', 'allOf', 'oneOf'] as const) {
    if (result[key])
      result[key] = result[key]!.map((item) =>
        typeof item === 'object' ? acceptedInput(item) : item
      )
  }
  return result
}
function requestSchema(validator: Validator): Schema {
  const schema = acceptedInput(validator.toJSONSchema())
  delete schema.properties?.params
  if (schema.required) schema.required = schema.required.filter((key) => key !== 'params')
  return schema
}
function parameters(validator: Validator, location: 'path' | 'query'): Parameter[] {
  const schema = validator.toJSONSchema()
  const source = location === 'path' ? schema.properties?.params : schema
  if (!source || typeof source === 'boolean') return []
  return Object.entries(source.properties ?? {})
    .filter(([name]) => location !== 'query' || name !== 'params')
    .map(([name, definition]) => ({
      name,
      in: location,
      required: location === 'path' || Boolean(source.required?.includes(name)),
      schema: typeof definition === 'boolean' ? {} : definition,
    }))
}

const publicVariant: Record<string, Schema> = {
  id,
  sku: string,
  optionSignature: string,
  price: money,
  compareAtPrice: nullableMoney,
  minPurchaseQty: { ...quantity, minimum: 1 },
  maxPurchaseQty: {
    anyOf: [{ ...quantity, minimum: 1 }, { type: 'null' }],
    description: 'Legacy field. Public storefront quantities are capped by available stock.',
  },
  currentPrice: money,
  attributes: {
    ...array(ref('AttributeAssignment')),
    description: 'Always present, including an empty array for variants without assigned options.',
  },
  availableQty: quantity,
  inStock: { type: 'boolean' } as Schema,
}
const category: Record<string, Schema> = {
  id,
  parentId: { anyOf: [id, { type: 'null' }] },
  name: string,
  slug: string,
  description: text,
  isVisible: { type: 'boolean' } as Schema,
  sortOrder: quantity,
  seoTitle: text,
  seoDescription: text,
}
const product: Record<string, Schema> = {
  id,
  name: string,
  slug: string,
  summary: text,
  publishedAt: date,
  seoTitle: text,
  seoDescription: text,
  category: ref('Category'),
  brand: { anyOf: [ref('Brand'), { type: 'null' }] },
  variants: array(ref('Variant')),
  images: array(ref('ProductImage')),
  attributes: array(ref('AttributeAssignment')),
}
const reviewFields = {
  id,
  productId: id,
  rating: { type: 'integer', minimum: 1, maximum: 5 } as Schema,
  body: string,
  createdAt: date,
  updatedAt: date,
  verifiedPurchase: { type: 'boolean', const: true } as Schema,
}
const ticketFields = {
  publicId: { type: 'string', format: 'uuid' } as Schema,
  orderId: { anyOf: [id, { type: 'null' }] } as Schema,
  subject: string,
  status: { type: 'string', enum: ['open', 'in_progress', 'closed'] } as Schema,
  closedAt: date,
  createdAt: date,
  updatedAt: date,
}
const messageFields = {
  id,
  body: string,
  createdAt: date,
  author: { type: 'string', enum: ['customer', 'admin', 'guest', 'system'] } as Schema,
}
const permissionFields = { id, key: string, module: string, description: text }
const schemas: Record<string, Schema> = {
  Review: object(reviewFields),
  OwnReview: object({
    ...reviewFields,
    orderItemId: id,
    status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
  }),
  AdminReview: object({
    ...reviewFields,
    orderItemId: id,
    status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
    userId: id,
    moderatedBy: { anyOf: [id, { type: 'null' }] },
    moderatedAt: date,
    moderationNote: text,
  }),
  ReviewSummary: object({
    count: quantity,
    averageRating: { type: ['number', 'null'], minimum: 1, maximum: 5 },
    histogram: array(
      object({ rating: { type: 'integer', minimum: 1, maximum: 5 }, count: quantity })
    ),
  }),
  ReviewReport: object({
    id,
    reviewId: id,
    userId: id,
    reason: string,
    status: { type: 'string', enum: ['pending', 'resolved', 'dismissed'] },
    reviewedBy: { anyOf: [id, { type: 'null' }] },
    reviewedAt: date,
    createdAt: date,
  }),
  ReportReceipt: object({
    id,
    status: { type: 'string', enum: ['pending', 'resolved', 'dismissed'] },
  }),
  SupportTicket: object(ticketFields),
  AdminSupportTicket: object({
    ...ticketFields,
    userId: { anyOf: [id, { type: 'null' }] },
    assignedTo: { anyOf: [id, { type: 'null' }] },
    anonymizedAt: date,
    contact: object({ name: text, email: text, phone: text }),
  }),
  SupportMessage: object(messageFields),
  AdminSupportMessage: object({
    ...messageFields,
    isInternal: { type: 'boolean' },
    actorAdminId: { anyOf: [id, { type: 'null' }] },
    actorUserId: { anyOf: [id, { type: 'null' }] },
  }),
  Permission: object(permissionFields),
  Role: object({
    id,
    name: string,
    slug: string,
    description: text,
    isSystem: { type: 'boolean' },
    permissions: array(ref('Permission')),
  }),
  Staff: object({
    id,
    fullName: string,
    email: string,
    status: { type: 'string', enum: ['active', 'suspended'] },
    isSuperAdmin: { type: 'boolean' },
    lastLoginAt: date,
    createdAt: date,
    roles: array(object({ id, name: string, slug: string })),
  }),
  AccountAcknowledgement: object({ data: object({ message: string }) }),
  MfaStatus: object({
    enabled: { type: 'boolean' },
    pending: { type: 'boolean' },
    recoveryCodesRemaining: { type: 'integer', minimum: 0, maximum: 10 },
  }),
  MfaSetup: object({
    secret: {
      type: 'string',
      description: 'Shown for enrollment only; save in an authenticator app.',
    },
    otpauthUri: string,
  }),
  RecoveryCodes: object({
    data: object({
      recoveryCodes: array({
        type: 'string',
        description: 'Shown once. Store securely. Each code is single-use.',
      }),
    }),
  }),
  SearchMetrics: object({
    days: quantity,
    totalSearches: quantity,
    noResultsSearches: quantity,
    noResultsRate: { type: 'number', minimum: 0, maximum: 1 },
    popular: array(object({ term: string, count: quantity, noResultsCount: quantity })),
  }),
  DeliveryArea: object({
    id,
    parentId: { anyOf: [id, { type: 'null' }] },
    name: string,
    code: string,
    kind: { type: 'string', enum: ['division', 'district', 'upazila', 'area'] },
    isActive: { type: 'boolean' },
  }),
  DeliveryZone: object({
    id,
    name: string,
    fee: money,
    freeDeliveryThreshold: nullableMoney,
    minDays: quantity,
    maxDays: quantity,
    codAvailable: { type: 'boolean' },
    isActive: { type: 'boolean' },
  }),
  Address: object(
    {
      id,
      label: string,
      recipientName: string,
      phone: string,
      areaId: id,
      addressLine: string,
      landmark: text,
      postalCode: text,
      isDefault: { type: 'boolean' },
      area: ref('DeliveryArea'),
    },
    [
      'id',
      'label',
      'recipientName',
      'phone',
      'areaId',
      'addressLine',
      'postalCode',
      'isDefault',
      'area',
    ]
  ),
  TaxClass: object({ id, name: string, code: string }),
  TaxRate: object({
    id,
    taxClassId: id,
    name: string,
    rateBps: { type: 'integer', minimum: 0, maximum: 10000 },
    inclusive: { type: 'boolean' },
    startsAt: { type: 'string', format: 'date-time' },
    endsAt: date,
    isActive: { type: 'boolean' },
  }),
  QuoteLine: object({
    variantId: id,
    productId: id,
    productName: string,
    sku: string,
    quantity,
    unitPrice: money,
    subtotal: money,
    tax: money,
    includedTax: money,
    total: money,
    taxRateBps: { type: 'integer', minimum: 0, maximum: 10000 },
    taxInclusive: { type: 'boolean' },
  }),
  CheckoutQuote: object({
    currency: { type: 'string', const: 'BDT' },
    quotedAt: { type: 'string', format: 'date-time' },
    addressId: { anyOf: [id, { type: 'null' }] },
    areaId: { anyOf: [id, { type: 'null' }] },
    zoneId: id,
    minDeliveryDays: quantity,
    maxDeliveryDays: quantity,
    items: array(ref('QuoteLine')),
    subtotal: money,
    discount: money,
    tax: money,
    includedTax: money,
    deliveryFee: money,
    total: money,
    freeDeliveryThreshold: nullableMoney,
    remainingForFreeDelivery: nullableMoney,
  }),
  ProductImage: object({
    id,
    productId: id,
    variantId: { anyOf: [id, { type: 'null' }] },
    altText: string,
    sortOrder: quantity,
    url: string,
  }),
  AttributeAssignment: object({
    attributeId: id,
    valueId: id,
    name: string,
    slug: string,
    value: string,
  }),
  AttributeValue: object({ id, attributeId: id, value: string, sortOrder: quantity }),
  Attribute: object({ id, name: string, slug: string, values: array(ref('AttributeValue')) }),
  Collection: object({
    id,
    name: string,
    slug: string,
    description: text,
    isActive: { type: 'boolean' },
    startsAt: date,
    endsAt: date,
  }),
  CartMergeAdjustment: object({ variantId: id, requested: quantity, quantity, reason: string }),
  CartLine: object({
    id,
    productId: id,
    productName: string,
    productSlug: string,
    variantId: id,
    sku: string,
    quantity,
    minQuantity: quantity,
    maxQuantity: { anyOf: [quantity, { type: 'null' }] },
    availableQuantity: quantity,
    unitPrice: money,
    lineTotal: { type: 'string', pattern: '^[0-9]+$' },
    issue: text,
  }),
  Cart: object({
    publicId: text,
    expiresAt: date,
    items: array(ref('CartLine')),
    itemCount: { type: 'integer', minimum: 0 },
    subtotal: { type: 'string', pattern: '^[0-9]+$' },
    currency: { type: 'string', const: 'BDT' },
    canCheckout: { type: 'boolean' },
  }),
  SignupInput: requestSchema(signupValidator),
  LoginInput: requestSchema(loginValidator),
  CustomerLoginInput: requestSchema(customerLoginValidator),
  StartPublicPhoneInput: requestSchema(mobile.startPublicPhoneValidator),
  StartPhoneChangeInput: requestSchema(mobile.startPhoneChangeValidator),
  ConfirmPhoneChangeInput: requestSchema(mobile.confirmPhoneChangeValidator),
  PhonePasswordResetInput: requestSchema(mobile.phonePasswordResetValidator),
  CustomerPasswordChangeInput: requestSchema(mobile.customerPasswordChangeValidator),
  AdminProfileInput: requestSchema(adminProfileValidator),
  ProfileInput: requestSchema(profileValidator),
  CategoryCreateInput: requestSchema(catalog.createCategoryValidator),
  CategoryUpdateInput: requestSchema(catalog.updateCategoryValidator),
  BrandCreateInput: requestSchema(catalog.createBrandValidator),
  BrandUpdateInput: requestSchema(catalog.updateBrandValidator),
  ProductCreateInput: requestSchema(catalog.createProductValidator),
  ProductUpdateInput: requestSchema(catalog.updateProductValidator),
  VariantCreateInput: requestSchema(catalog.createVariantValidator),
  VariantUpdateInput: requestSchema(catalog.updateVariantValidator),
  InventoryAdjustmentInput: requestSchema(stockAdjustmentValidator),
  Customer: object(
    {
      id,
      fullName: text,
      email: { type: ['string', 'null'], format: 'email' },
      phone: text,
      phoneVerifiedAt: date,
      emailVerifiedAt: date,
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: date,
    },
    ['id', 'fullName', 'email', 'phone', 'emailVerifiedAt', 'createdAt', 'updatedAt']
  ),
  Admin: object({
    id,
    fullName: string,
    email: { type: 'string', format: 'email' },
    isSuperAdmin: { type: 'boolean' },
    permissions: array(string),
  }),
  Category: object(category),
  Brand: object({ id, name: string, slug: string, isActive: { type: 'boolean' } }),
  Variant: object(publicVariant),
  AdminVariant: object({
    ...publicVariant,
    productId: id,
    salePrice: nullableMoney,
    saleStartsAt: date,
    saleEndsAt: date,
    costPrice: nullableMoney,
    stockQty: quantity,
    reservedQty: quantity,
    lowStockThreshold: quantity,
    isActive: { type: 'boolean' },
  }),
  Product: object(product),
  ProductDetail: object({ ...product, description: text }),
  AdminProduct: object({
    ...product,
    description: text,
    status: { type: 'string', enum: ['draft', 'published', 'unpublished', 'archived'] },
    categoryId: id,
    brandId: { anyOf: [id, { type: 'null' }] },
    taxClassId: { anyOf: [id, { type: 'null' }] },
    keywords: string,
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    variants: array(ref('AdminVariant')),
  }),
  InventoryMovement: object({
    id: { type: 'string', pattern: '^\\d+$' },
    variantId: id,
    changeQty: { type: 'integer', minimum: -2147483647, maximum: 2147483647 },
    reason: { type: 'string', const: 'adjustment' },
    operationKey: string,
    note: text,
    actorAdminId: id,
    createdAt: { type: 'string', format: 'date-time' },
  }),
  Pagination: object({
    total: quantity,
    perPage: quantity,
    currentPage: quantity,
    lastPage: quantity,
    firstPage: quantity,
    firstPageUrl: string,
    lastPageUrl: string,
    nextPageUrl: text,
    previousPageUrl: text,
  }),
  BusinessError: object({
    success: { type: 'boolean', const: false },
    error: object({ code: string, message: string }),
  }),
  FrameworkError: object({
    errors: array(object({ message: string, code: string, field: string }, ['message'])),
  }),
  ValidationError: object({
    errors: array(
      object(
        {
          message: string,
          rule: string,
          field: string,
          meta: { type: 'object', additionalProperties: true },
        },
        ['message', 'rule', 'field']
      )
    ),
  }),
}
const error = (description: string): ApiResponse =>
  json(description, { anyOf: [ref('BusinessError'), ref('FrameworkError')] })
const page = (schema: string) => object({ data: array(ref(schema)), metadata: ref('Pagination') })
const paths: Record<string, Partial<Record<Method, Operation>>> = {}
const csrfMethods = new Set<Method>(['post', 'put', 'patch', 'delete'])

type Details = {
  summary: string
  tag: string
  schema?: Schema
  status?: number
  description?: string
  input?: string
  validator?: Validator
  query?: Validator
  guard?: 'customer' | 'admin'
  example?: object
  errors?: number[]
  throttled?: boolean
  credentials?: boolean
  multipart?: boolean
}
function operation(method: Method, path: string, details: Details) {
  const permission = adminOperationPermissions[`${method.toUpperCase()} ${path}`]
  const modifying = csrfMethods.has(method)
  const security: Record<string, string[]> = {}
  if (details.guard) security.sessionCookie = []
  if (modifying) security.csrfToken = []
  const responses: Record<string, ApiResponse> = {
    [details.status ?? 200]:
      details.status === 204
        ? { description: 'Completed; no response body.' }
        : json('Success', details.schema ?? {}),
    500: error('Unexpected server error; production responses do not expose internals.'),
    503: {
      ...error('Temporary database contention; retry the same operation key where applicable.'),
      headers: {
        'Retry-After': {
          description: 'Seconds before retry.',
          schema: { type: 'integer', minimum: 1 },
        },
      },
    },
  }
  if (details.guard || details.credentials)
    responses[401] = error(
      'Missing/invalid session or invalid, suspended or deleted account credentials.'
    )
  if (modifying || permission)
    responses[403] = error(
      'Invalid or missing CSRF token (E_BAD_CSRF_TOKEN), or missing permission.'
    )
  if (details.input || details.validator || details.query)
    responses[422] = json('Vine validation error, or invalid business fields.', {
      anyOf: [ref('ValidationError'), ref('BusinessError')],
    })
  for (const code of details.errors ?? [])
    responses[code] = error(
      code === 404
        ? 'Resource not found or not publicly visible.'
        : 'Operation conflicts with existing data or business state.'
    )
  if (details.throttled)
    responses[429] = {
      ...error('Rate limit exceeded.'),
      headers: {
        'Retry-After': {
          description: 'Seconds before retry.',
          schema: { type: 'integer', minimum: 1 },
        },
      },
    }
  const entry: Operation = {
    operationId: `${method}_${path.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    tags: [details.tag],
    summary: details.summary,
    description: details.description,
    security: Object.keys(security).length ? [security] : [],
    responses,
  }
  const params = details.validator ? parameters(details.validator, 'path') : []
  const query = details.query ? parameters(details.query, 'query') : []
  if (params.length || query.length) entry.parameters = [...params, ...query]
  if (details.input)
    entry.requestBody = {
      required: true,
      content: {
        [details.multipart ? 'multipart/form-data' : 'application/json']: {
          schema: ref(details.input),
          ...(details.example ? { example: details.example } : {}),
        },
      },
    }
  if (details.guard) entry['x-auth-guard'] = details.guard
  if (permission) entry['x-permission'] = permission
  paths[`/api/v1${path}`] ??= {}
  paths[`/api/v1${path}`][method] = entry
}

const signupExample = {
  fullName: 'Customer Name',
  email: 'customer@example.com',
  password: 'a-long-private-password',
  passwordConfirmation: 'a-long-private-password',
  phone: '+8801712345678',
}
operation('get', '/auth/csrf-token', {
  summary: 'Establish session and get a CSRF token',
  tag: 'Customer authentication',
  schema: envelope('csrfToken', string),
  description:
    'Keep the HTTP-only session cookie. Use this token as X-CSRF-TOKEN on every modifying request. Cache-Control: no-store. Swagger UI fetches and attaches it automatically.',
})
operation('post', '/auth/signup', {
  summary: 'Register and sign in a customer',
  tag: 'Customer authentication',
  input: 'SignupInput',
  schema: object({
    data: object({
      user: ref('Customer'),
      cartMergeAdjustments: array(ref('CartMergeAdjustment')),
    }),
  }),
  status: 201,
  errors: [409],
  throttled: true,
  example: signupExample,
  description:
    'Creates a customer only. In mobile mode, send a canonicalizable mobile number, signup challenge ID, and code. Email is optional in mobile mode and required in legacy mode. Password confirmation must match. Extra privilege/status fields are discarded. Five requests/hour/IP.',
})
operation('post', '/auth/login', {
  summary: 'Sign in a customer',
  tag: 'Customer authentication',
  input: 'CustomerLoginInput',
  credentials: true,
  schema: object({
    data: object({
      user: ref('Customer'),
      cartMergeAdjustments: array(ref('CartMergeAdjustment')),
    }),
  }),
  throttled: true,
  example: { email: 'customer@example.com', password: 'a-long-private-password' },
  description:
    'Sets the customer session guard and rotates the session ID. No bearer token is issued. Provide either a verified mobile number in mobile mode or an eligible legacy email. Ten login requests/minute/IP across both guards; five credential failures/15 minutes per actor, identifier and IP.',
})
operation('delete', '/auth/session', {
  summary: 'Sign out the customer',
  tag: 'Customer authentication',
  status: 204,
  description:
    'Idempotent. Requires CSRF but not an authenticated customer. Preserves any admin session and rotates the session ID.',
})
operation('get', '/account/profile', {
  summary: 'Read customer profile',
  tag: 'Customer account',
  guard: 'customer',
  schema: envelope('user', ref('Customer')),
})
operation('patch', '/account/profile', {
  summary: 'Update customer name and phone',
  tag: 'Customer account',
  guard: 'customer',
  input: 'ProfileInput',
  schema: envelope('user', ref('Customer')),
  description:
    'Updates fullName. Legacy unverified accounts may update phone when mobile verification is disabled. Verified numbers can only change through the mobile confirmation flow. Email, passwords, ownership and privilege fields are discarded.',
})
operation('post', '/admin/auth/login', {
  summary: 'Sign in a staff account',
  tag: 'Admin authentication',
  input: 'LoginInput',
  credentials: true,
  schema: envelope('admin', ref('Admin')),
  throttled: true,
  example: { email: 'staff@example.com', password: 'a-private-staff-password' },
  description:
    'Separate admin guard; customer credentials cannot authenticate here. Rotates the session ID and preserves any customer session. No public staff registration exists.',
})
operation('delete', '/admin/auth/session', {
  summary: 'Sign out the admin',
  tag: 'Admin authentication',
  status: 204,
  description:
    'Idempotent; requires CSRF. Preserves the customer guard and rotates the session ID.',
})
operation('patch', '/admin/account/profile', {
  summary: 'Update your staff display name',
  tag: 'Admin account',
  guard: 'admin',
  input: 'AdminProfileInput',
  schema: envelope('admin', ref('Admin')),
  example: { fullName: 'Samira Rahman' },
  description:
    'Requires an active staff session and CSRF token. Every staff member can update their own fullName. The session determines the account. Additional fields are discarded.',
})
operation('get', '/admin/account/profile', {
  summary: 'Read staff profile and effective permissions',
  tag: 'Admin account',
  guard: 'admin',
  schema: envelope('admin', ref('Admin')),
})

operation('get', '/categories', {
  summary: 'List visible categories',
  tag: 'Public catalog',
  query: catalog.paginationValidator,
  schema: page('Category'),
})
operation('get', '/categories/{slug}', {
  summary: 'Read a visible category',
  tag: 'Public catalog',
  validator: catalog.slugValidator,
  schema: envelope('category', ref('Category')),
  errors: [404],
})
operation('get', '/brands', {
  summary: 'List active brands',
  tag: 'Public catalog',
  query: catalog.paginationValidator,
  schema: page('Brand'),
})
operation('get', '/products', {
  summary: 'Browse and search published products',
  tag: 'Public catalog',
  query: catalog.productListValidator,
  schema: page('Product'),
  description:
    'Filters are server-side. Price/stock bounds must match the same active variant; sorting uses the lowest active current price. Search matches literal substrings over name/keywords/SKU. Category matches exactly, not descendants. Stock is not reserved by browsing.',
})
operation('get', '/products/{slug}', {
  summary: 'Read a published product and its active variants',
  tag: 'Public catalog',
  validator: catalog.slugValidator,
  schema: envelope('product', ref('ProductDetail')),
  errors: [404],
})

const admin = { guard: 'admin' as const }
for (const [resource, label, update, response] of [
  ['categories', 'category', catalog.updateCategoryValidator, 'Category'],
  ['brands', 'brand', catalog.updateBrandValidator, 'Brand'],
] as const) {
  operation('get', `/admin/${resource}`, {
    ...admin,
    summary: `List all ${resource}`,
    tag: 'Admin catalog',
    query: catalog.paginationValidator,
    schema: page(response),
  })
  operation('post', `/admin/${resource}`, {
    ...admin,
    summary: `Create ${label}`,
    tag: 'Admin catalog',
    input: `${response}CreateInput`,
    schema: envelope(label, ref(response)),
    status: 201,
    errors: [404, 409],
  })
  operation('patch', `/admin/${resource}/{id}`, {
    ...admin,
    summary: `Edit ${label}`,
    tag: 'Admin catalog',
    validator: update,
    input: `${response}UpdateInput`,
    schema: envelope(label, ref(response)),
    errors: [404, 409],
    description:
      resource === 'categories'
        ? 'Category tree edits reject cycles. Visibility is independent per category.'
        : 'An inactive brand can be reactivated.',
  })
  operation('delete', `/admin/${resource}/{id}`, {
    ...admin,
    summary: resource === 'brands' ? 'Deactivate brand' : 'Soft-delete category',
    tag: 'Admin catalog',
    validator: catalog.idValidator,
    status: 204,
    errors: [404, 409],
    description:
      resource === 'brands'
        ? 'Preserves all product references and the reserved slug.'
        : 'Move/remove undeleted children and products first. Slugs remain reserved.',
  })
}
operation('get', '/admin/products', {
  ...admin,
  summary: 'List products including drafts',
  tag: 'Admin products',
  query: catalog.adminProductListValidator,
  schema: page('AdminProduct'),
})
operation('get', '/admin/products/{id}', {
  ...admin,
  summary: 'Read full editable product',
  tag: 'Admin products',
  validator: catalog.idValidator,
  schema: envelope('product', ref('AdminProduct')),
  errors: [404],
})
operation('post', '/admin/products', {
  ...admin,
  summary: 'Create draft and variants atomically',
  tag: 'Admin products',
  input: 'ProductCreateInput',
  schema: envelope('product', ref('AdminProduct')),
  status: 201,
  errors: [404, 409],
  example: {
    name: 'Cotton T-shirt',
    slug: 'cotton-t-shirt',
    categoryId: 1,
    variants: [{ sku: 'TSHIRT-BLACK-M', optionSignature: 'black-m', price: '12500' }],
  },
  description:
    'Requires 1–100 variants; stock starts at zero. Client status, stock and ownership overrides are discarded. Money is integer poisha in strings. Slugs/SKUs/signatures remain reserved after soft deletion.',
})
operation('patch', '/admin/products/{id}', {
  ...admin,
  summary: 'Edit, publish, unpublish or archive product',
  tag: 'Admin products',
  validator: catalog.updateProductValidator,
  input: 'ProductUpdateInput',
  schema: envelope('product', ref('AdminProduct')),
  errors: [404, 409],
  description:
    'Publishing requires an active variant and records the first publishedAt server-side. Description is plain text. Caller cannot set publishedAt.',
})
operation('delete', '/admin/products/{id}', {
  ...admin,
  summary: 'Archive and soft-delete product',
  tag: 'Admin products',
  validator: catalog.idValidator,
  status: 204,
  errors: [404],
})
operation('post', '/admin/products/{id}/variants', {
  ...admin,
  summary: 'Add variant',
  tag: 'Admin variants',
  validator: catalog.createVariantValidator,
  input: 'VariantCreateInput',
  schema: envelope('variant', ref('AdminVariant')),
  status: 201,
  errors: [404, 409],
  description:
    'Maximum 100 undeleted variants per product. SKU is trimmed/uppercased. optionSignature defaults to default and must be unique within the product. Adjust stock through the inventory API.',
})
operation('patch', '/admin/products/{id}/variants/{variantId}', {
  ...admin,
  summary: 'Edit variant prices and purchase limits',
  tag: 'Admin variants',
  validator: catalog.updateVariantValidator,
  input: 'VariantUpdateInput',
  schema: envelope('variant', ref('AdminVariant')),
  errors: [404, 409],
  description:
    'Variant must belong to the product. Sale price must be lower than regular price with a valid [start,end) window. salePrice=null clears the window. Cannot disable reserved stock or the last active variant on a published product.',
})
operation('delete', '/admin/products/{id}/variants/{variantId}', {
  ...admin,
  summary: 'Soft-delete variant',
  tag: 'Admin variants',
  validator: catalog.variantIdValidator,
  status: 204,
  errors: [404, 409],
})
operation('post', '/admin/inventory/adjustments', {
  guard: 'admin',

  summary: 'Adjust stock with an idempotent ledger entry',
  tag: 'Admin inventory',
  input: 'InventoryAdjustmentInput',
  schema: envelope('movement', ref('InventoryMovement')),
  status: 201,
  errors: [404, 409],
  example: {
    variantId: 1,
    changeQty: 10,
    operationKey: 'opening-stock-20261021-001',
    note: 'Opening stock count',
  },
  description:
    'Actor comes from the admin session. Replaying the same key/payload returns the original movement; conflicting reuse is 409. Keys are scoped to the admin. Adjustments cannot be zero or reduce physical stock below reserved stock. No reservation occurs here.',
})

const newInputs: Record<string, Validator> = {
  ReviewCreateInput: engagement.reviewCreateValidator,
  ReviewUpdateInput: engagement.reviewUpdateValidator,
  ReviewModerationInput: engagement.reviewModerationValidator,
  ReviewReportInput: engagement.reviewReportValidator,
  ReportDecisionInput: engagement.reportDecisionValidator,
  TicketCreateInput: engagement.ticketCreateValidator,
  SupportMessageInput: engagement.supportMessageValidator,
  AdminSupportMessageInput: engagement.adminSupportMessageValidator,
  TicketUpdateInput: engagement.ticketUpdateValidator,
  StaffCreateInput: administration.staffCreateValidator,
  StaffUpdateInput: administration.staffUpdateValidator,
  RoleCreateInput: administration.roleCreateValidator,
  RoleUpdateInput: administration.roleUpdateValidator,
  StaffRolesInput: administration.staffRolesValidator,
  RolePermissionsInput: administration.rolePermissionsValidator,
  RecoveryRequestInput: accountSecurity.recoveryRequestValidator,
  PasswordResetInput: accountSecurity.passwordResetValidator,
  AdminPasswordResetInput: accountSecurity.adminPasswordResetValidator,
  VerificationTokenInput: accountSecurity.verificationTokenValidator,
  MfaSetupInput: accountSecurity.mfaSetupValidator,
  MfaConfirmInput: accountSecurity.mfaConfirmValidator,
  MfaCredentialInput: accountSecurity.mfaCredentialValidator,
  MfaChallengeInput: accountSecurity.mfaChallengeValidator,
  RelationshipsInput: discovery.relationshipsValidator,
  SearchInput: discovery.searchValidator,
  AddressCreateInput: delivery.addressCreateValidator,
  AddressUpdateInput: delivery.addressUpdateValidator,
  AreaCreateInput: delivery.areaCreateValidator,
  AreaUpdateInput: delivery.areaUpdateValidator,
  ZoneCreateInput: delivery.zoneCreateValidator,
  ZoneUpdateInput: delivery.zoneUpdateValidator,
  ZoneAreasInput: delivery.zoneAreasValidator,
  QuoteInput: delivery.quoteValidator,
  TaxClassCreateInput: taxes.taxClassCreateValidator,
  TaxClassUpdateInput: taxes.taxClassUpdateValidator,
  TaxRateCreateInput: taxes.taxRateCreateValidator,
  TaxRateUpdateInput: taxes.taxRateUpdateValidator,
  ImageUploadInput: merchandising.imageUploadValidator,
  ImageUpdateInput: merchandising.imageUpdateValidator,
  ImageOrderInput: merchandising.imageOrderValidator,
  AttributeCreateInput: merchandising.attributeCreateValidator,
  AttributeUpdateInput: merchandising.attributeUpdateValidator,
  ValueCreateInput: merchandising.valueCreateValidator,
  ValueUpdateInput: merchandising.valueUpdateValidator,
  ValueOrderInput: merchandising.valueOrderValidator,
  ProductAttributesInput: merchandising.productAttributesValidator,
  VariantAttributesInput: merchandising.variantAttributesValidator,
  CollectionCreateInput: merchandising.collectionCreateValidator,
  CollectionUpdateInput: merchandising.collectionUpdateValidator,
  CollectionProductsInput: merchandising.collectionProductsValidator,
  CartAddInput: shopping.cartAddValidator,
  CartUpdateInput: shopping.cartUpdateValidator,
  WishlistAddInput: shopping.wishlistAddValidator,
  SavedProductsInput: shopping.savedProductsValidator,
  RecentProductsInput: shopping.recentProductsValidator,
}
for (const [name, validator] of Object.entries(newInputs)) schemas[name] = requestSchema(validator)
const adminCatalog = { guard: 'admin' as const }
const collectionDetail = object({
  data: object({ collection: ref('Collection'), products: array(ref('Product')) }),
})
operation('get', '/attributes', {
  summary: 'List product attributes and ordered values',
  tag: 'Public catalog',
  query: catalog.paginationValidator,
  schema: page('Attribute'),
})
operation('get', '/admin/attributes', {
  ...adminCatalog,
  summary: 'List attributes',
  tag: 'Admin attributes',
  query: catalog.paginationValidator,
  schema: page('Attribute'),
})
operation('post', '/admin/attributes', {
  ...adminCatalog,
  summary: 'Create attribute',
  tag: 'Admin attributes',
  input: 'AttributeCreateInput',
  status: 201,
  schema: envelope('attribute', ref('Attribute')),
  errors: [409],
})
operation('patch', '/admin/attributes/{id}', {
  ...adminCatalog,
  summary: 'Edit attribute',
  tag: 'Admin attributes',
  input: 'AttributeUpdateInput',
  validator: merchandising.attributeUpdateValidator,
  schema: envelope('attribute', ref('Attribute')),
  errors: [404, 409],
})
operation('delete', '/admin/attributes/{id}', {
  ...adminCatalog,
  summary: 'Delete unused attribute and its values',
  tag: 'Admin attributes',
  validator: catalog.idValidator,
  status: 204,
  errors: [404, 409],
})
operation('post', '/admin/attributes/{id}/values', {
  ...adminCatalog,
  summary: 'Add attribute value',
  tag: 'Admin attributes',
  input: 'ValueCreateInput',
  validator: merchandising.valueCreateValidator,
  status: 201,
  schema: envelope('value', ref('AttributeValue')),
  errors: [404, 409],
  description: 'Maximum 200 values per attribute; new values append to the ordered list.',
})
operation('patch', '/admin/attributes/{id}/values/{valueId}', {
  ...adminCatalog,
  summary: 'Rename attribute value',
  tag: 'Admin attributes',
  input: 'ValueUpdateInput',
  validator: merchandising.valueUpdateValidator,
  schema: envelope('value', ref('AttributeValue')),
  errors: [404, 409],
})
operation('delete', '/admin/attributes/{id}/values/{valueId}', {
  ...adminCatalog,
  summary: 'Delete unused attribute value',
  tag: 'Admin attributes',
  validator: merchandising.valueIdValidator,
  status: 204,
  errors: [404, 409],
})
operation('put', '/admin/attributes/{id}/values/order', {
  ...adminCatalog,
  summary: 'Replace attribute value order',
  tag: 'Admin attributes',
  input: 'ValueOrderInput',
  validator: merchandising.valueOrderValidator,
  schema: envelope('values', array(ref('AttributeValue'))),
  errors: [404],
  description:
    'Supply every current value ID exactly once in the desired order. The operation is atomic.',
})
operation('put', '/admin/products/{id}/attributes', {
  ...adminCatalog,
  summary: 'Replace declared product attribute values',
  tag: 'Admin attributes',
  input: 'ProductAttributesInput',
  validator: merchandising.productAttributesValidator,
  status: 204,
  errors: [404, 409],
  description: 'Supply all allowed value IDs. Values used by variants cannot be removed.',
})
operation('put', '/admin/products/{id}/variants/{variantId}/attributes', {
  ...adminCatalog,
  summary: 'Replace selected variant options',
  tag: 'Admin attributes',
  input: 'VariantAttributesInput',
  validator: merchandising.variantAttributesValidator,
  status: 204,
  errors: [404, 409],
  description:
    'One value per attribute, declared on this product. Generates a deterministic option signature; duplicate combinations and reserved variants are rejected.',
})
for (const prefix of ['', '/admin']) {
  const access = prefix ? adminCatalog : {}
  operation('get', `${prefix}/collections`, {
    ...access,
    summary: 'List collections',
    tag: prefix ? 'Admin collections' : 'Public catalog',
    query: catalog.paginationValidator,
    schema: page('Collection'),
    description:
      'Public results require an active collection inside its optional [start,end) schedule.',
  })
  operation('get', `${prefix}/collections/{${prefix ? 'id' : 'slug'}}`, {
    ...access,
    summary: 'Get collection and ordered products',
    tag: prefix ? 'Admin collections' : 'Public catalog',
    validator: prefix ? catalog.idValidator : catalog.slugValidator,
    schema: collectionDetail,
    errors: [404],
    description:
      'Products retain curated order. Public results exclude unpublished, archived and unavailable catalog entries. No bundle pricing is implied.',
  })
}
operation('post', '/admin/collections', {
  ...adminCatalog,
  summary: 'Create collection',
  tag: 'Admin collections',
  input: 'CollectionCreateInput',
  status: 201,
  schema: envelope('collection', ref('Collection')),
  errors: [409],
  description: 'Collections default inactive. Optional end must follow start.',
})
operation('patch', '/admin/collections/{id}', {
  ...adminCatalog,
  summary: 'Edit collection and publication schedule',
  tag: 'Admin collections',
  input: 'CollectionUpdateInput',
  validator: merchandising.collectionUpdateValidator,
  schema: envelope('collection', ref('Collection')),
  errors: [404, 409],
})
operation('delete', '/admin/collections/{id}', {
  ...adminCatalog,
  summary: 'Deactivate collection',
  tag: 'Admin collections',
  validator: catalog.idValidator,
  status: 204,
  errors: [404],
  description: 'Retains membership and slug for later reactivation.',
})
operation('put', '/admin/collections/{id}/products', {
  ...adminCatalog,
  summary: 'Replace ordered collection membership',
  tag: 'Admin collections',
  input: 'CollectionProductsInput',
  validator: merchandising.collectionProductsValidator,
  schema: collectionDetail,
  errors: [404],
  description:
    'At most 200 unique product IDs, in display order. An empty array clears membership. Atomic and idempotent.',
})
operation('post', '/admin/products/{id}/images', {
  ...adminCatalog,
  summary: 'Upload product image to local storage',
  tag: 'Admin product media',
  input: 'ImageUploadInput',
  validator: merchandising.imageUploadValidator,
  multipart: true,
  status: 201,
  schema: envelope('image', ref('ProductImage')),
  errors: [404],
  description:
    'Multipart form: image, altText and optional variantId. Maximum 5 MB; JPEG, PNG and WebP only. Requires a recognized image header and matching content-detected MIME type. UUID filenames, maximum 20 images per product. Appends to gallery; first image is primary. Variant must belong to product. Storage keys are private.',
})
operation('patch', '/admin/products/{id}/images/{imageId}', {
  ...adminCatalog,
  summary: 'Edit image alt text or variant association',
  tag: 'Admin product media',
  input: 'ImageUpdateInput',
  validator: merchandising.imageUpdateValidator,
  schema: envelope('image', ref('ProductImage')),
  errors: [404],
})
operation('put', '/admin/products/{id}/images/order', {
  ...adminCatalog,
  summary: 'Replace complete gallery order',
  tag: 'Admin product media',
  input: 'ImageOrderInput',
  validator: merchandising.imageOrderValidator,
  schema: envelope('images', array(ref('ProductImage'))),
  errors: [404],
  description:
    'Every current image ID exactly once, in display order. First is primary. Atomic and idempotent.',
})
operation('delete', '/admin/products/{id}/images/{imageId}', {
  ...adminCatalog,
  summary: 'Delete image and local file',
  tag: 'Admin product media',
  validator: merchandising.imageIdValidator,
  status: 204,
  errors: [404],
})
for (const prefix of ['', '/admin']) {
  const path = `${prefix}/products/{id}/images/{imageId}/content`
  operation('get', path, {
    ...(prefix ? adminCatalog : {}),
    summary: prefix ? 'Preview draft product image' : 'Download published product image',
    tag: prefix ? 'Admin product media' : 'Public catalog',
    validator: merchandising.imageIdValidator,
    errors: [404],
    description:
      'Returns image bytes, Content-Type derived from the stored validated type, nosniff and no-store. Public downloads require the product to remain publicly visible. Use this admin endpoint to preview draft images.',
  })
  paths[`/api/v1${path}`]!.get!.responses[200] = {
    description: 'Image bytes',
    content: {
      'image/jpeg': { schema: { type: 'string', format: 'binary' } },
      'image/png': { schema: { type: 'string', format: 'binary' } },
      'image/webp': { schema: { type: 'string', format: 'binary' } },
    },
  }
}
const cartRules =
  'Uses the customer session when signed in, otherwise a signed HTTP-only chinashop-guest-cart cookie (30 days). Admin sessions do not identify a customer. No stock reservation. Current sale prices, available stock and minimum quantities are revalidated; invalid lines remain with an issue and canCheckout=false. Subtotal excludes delivery, discounts and tax; checkout will calculate the final total. Login/signup merges the guest cart once, returning cartMergeAdjustments for unavailable/capped quantities. Cart references never grant access.'
operation('get', '/cart', {
  summary: 'Get current cart and refreshed totals',
  tag: 'Cart',
  schema: envelope('cart', ref('Cart')),
  description: cartRules,
  credentials: true,
})
operation('post', '/cart/items', {
  summary: 'Add quantity to a selected variant',
  tag: 'Cart',
  input: 'CartAddInput',
  status: 201,
  schema: envelope('cart', ref('Cart')),
  errors: [404, 409],
  description:
    cartRules + ' Maximum 100 lines; adding an existing variant increments its quantity.',
  credentials: true,
})
operation('patch', '/cart/items/{id}', {
  summary: 'Set cart line quantity',
  tag: 'Cart',
  input: 'CartUpdateInput',
  validator: shopping.cartUpdateValidator,
  schema: envelope('cart', ref('Cart')),
  errors: [404, 409],
  description: cartRules,
  credentials: true,
})
operation('delete', '/cart/items/{id}', {
  summary: 'Remove owned cart line',
  tag: 'Cart',
  validator: catalog.idValidator,
  status: 204,
  errors: [404],
  description: cartRules,
  credentials: true,
})
operation('delete', '/cart', {
  summary: 'Clear current cart',
  tag: 'Cart',
  status: 204,
  description: cartRules,
  credentials: true,
})
const productsEnvelope = envelope('products', array(ref('Product')))
const wishlist = { guard: 'customer' as const, tag: 'Wishlist' }
operation('get', '/wishlist', {
  ...wishlist,
  summary: 'List saved visible products',
  schema: productsEnvelope,
})
operation('post', '/wishlist/items', {
  ...wishlist,
  summary: 'Save product idempotently',
  input: 'WishlistAddInput',
  status: 201,
  schema: productsEnvelope,
  errors: [404],
  description: 'At most 100 saved products per customer. Identity comes from the customer session.',
})
operation('delete', '/wishlist/items/{id}', {
  ...wishlist,
  summary: 'Remove saved product idempotently',
  validator: catalog.idValidator,
  status: 204,
  description: 'The path ID is a product ID, not another customer’s wishlist item ID.',
})
operation('delete', '/wishlist', { ...wishlist, summary: 'Clear customer wishlist', status: 204 })
operation('post', '/wishlist/merge', {
  ...wishlist,
  summary: 'Merge browser-local guest wishlist',
  input: 'SavedProductsInput',
  schema: productsEnvelope,
  description:
    'Submit up to 100 unique product IDs stored by the browser. Deduplicates existing entries and ignores products no longer publicly visible. Clear local IDs only after success.',
})
operation('post', '/wishlist/resolve', {
  summary: 'Resolve browser-local wishlist',
  tag: 'Wishlist',
  input: 'SavedProductsInput',
  schema: productsEnvelope,
  description:
    'Guest wishlist IDs remain in browser localStorage. Returns only visible products in submitted order. Does not persist IDs on the server.',
})
operation('post', '/recently-viewed/resolve', {
  summary: 'Resolve browser-local recently viewed products',
  tag: 'Recently viewed',
  input: 'RecentProductsInput',
  schema: productsEnvelope,
  description:
    'Keep up to 20 unique product IDs in browser localStorage, newest first. Move a viewed product to the front. This endpoint returns visible current products in that order without tracking browsing history on the server.',
})

const customerAddresses = { guard: 'customer' as const, tag: 'Customer addresses' }
operation('get', '/account/addresses', {
  ...customerAddresses,
  summary: 'List owned saved addresses',
  schema: envelope('addresses', array(ref('Address'))),
  description: 'Maximum 20 addresses. Default first. PII responses use no-store.',
})
operation('get', '/account/addresses/{id}', {
  ...customerAddresses,
  summary: 'Get owned saved address',
  validator: catalog.idValidator,
  schema: envelope('address', ref('Address')),
  errors: [404],
})
operation('post', '/account/addresses', {
  ...customerAddresses,
  summary: 'Save customer address',
  input: 'AddressCreateInput',
  schema: envelope('address', ref('Address')),
  status: 201,
  description:
    'First address becomes default. isDefault=true switches the default transactionally. Bangladesh mobile numbers normalize to +880. Area and all ancestors must be active. No ownership fields are accepted.',
})
operation('patch', '/account/addresses/{id}', {
  ...customerAddresses,
  summary: 'Update owned address or choose default',
  validator: delivery.addressUpdateValidator,
  input: 'AddressUpdateInput',
  schema: envelope('address', ref('Address')),
  errors: [404],
  description:
    'Use isDefault=true on the desired address to switch defaults. An existing default cannot be unset while other addresses exist.',
})
operation('delete', '/account/addresses/{id}', {
  ...customerAddresses,
  summary: 'Delete owned address',
  validator: catalog.idValidator,
  status: 204,
  errors: [404],
  description:
    'Deleting the default promotes the oldest remaining address. Order snapshots are independent.',
})
operation('get', '/delivery/areas', {
  summary: 'Browse active delivery hierarchy',
  tag: 'Delivery',
  query: delivery.areaListValidator,
  schema: page('DeliveryArea'),
  description:
    'Without q or parentId, returns root areas. parentId lists immediate children; q searches all levels. Disabled areas and descendants of disabled parents are excluded. Division → district → upazila → area; intermediate levels may be omitted.',
})
operation('get', '/delivery/options', {
  summary: 'Resolve delivery service for an area',
  tag: 'Delivery',
  query: delivery.deliveryOptionsValidator,
  schema: object({
    data: object({ zone: ref('DeliveryZone'), areaPath: array(ref('DeliveryArea')) }),
  }),
  description:
    'Closest mapped ancestor wins. A disabled nearest zone blocks delivery; it does not fall back to a broader zone. Returns configured fees, free-delivery threshold and delivery-day range. This endpoint does not calculate the cart total.',
})
const adminDelivery = { guard: 'admin' as const, tag: 'Admin delivery' }
operation('get', '/admin/delivery/areas', {
  ...adminDelivery,
  summary: 'Browse delivery areas including disabled entries',
  query: delivery.areaListValidator,
  schema: page('DeliveryArea'),
})
operation('post', '/admin/delivery/areas', {
  ...adminDelivery,
  summary: 'Create delivery area',
  input: 'AreaCreateInput',
  status: 201,
  schema: envelope('area', ref('DeliveryArea')),
  errors: [404, 409],
  description:
    'Code is normalized uppercase and unique. Parent kinds must be broader than their children. Cycles and invalid child hierarchy changes are rejected.',
})
operation('patch', '/admin/delivery/areas/{id}', {
  ...adminDelivery,
  summary: 'Edit delivery area',
  validator: delivery.areaUpdateValidator,
  input: 'AreaUpdateInput',
  schema: envelope('area', ref('DeliveryArea')),
  errors: [404, 409],
})
operation('delete', '/admin/delivery/areas/{id}', {
  ...adminDelivery,
  summary: 'Deactivate delivery area',
  validator: catalog.idValidator,
  status: 204,
  errors: [404],
  description:
    'Preserves saved addresses and mappings; descendant areas become unavailable publicly.',
})
operation('get', '/admin/delivery/zones', {
  ...adminDelivery,
  summary: 'List delivery zones',
  query: catalog.paginationValidator,
  schema: page('DeliveryZone'),
})
operation('get', '/admin/delivery/zones/{id}', {
  ...adminDelivery,
  summary: 'Get zone and direct area mappings',
  validator: catalog.idValidator,
  schema: object({ data: object({ zone: ref('DeliveryZone'), areaIds: array(id) }) }),
  errors: [404],
})
operation('post', '/admin/delivery/zones', {
  ...adminDelivery,
  summary: 'Create delivery zone',
  input: 'ZoneCreateInput',
  status: 201,
  schema: envelope('zone', ref('DeliveryZone')),
  description:
    'Money is integer poisha encoded as strings. A null freeDeliveryThreshold disables free delivery. Maximum delivery days cannot be below minimum.',
})
operation('patch', '/admin/delivery/zones/{id}', {
  ...adminDelivery,
  summary: 'Edit delivery fees and availability',
  validator: delivery.zoneUpdateValidator,
  input: 'ZoneUpdateInput',
  schema: envelope('zone', ref('DeliveryZone')),
  errors: [404],
})
operation('delete', '/admin/delivery/zones/{id}', {
  ...adminDelivery,
  summary: 'Deactivate delivery zone',
  validator: catalog.idValidator,
  status: 204,
  errors: [404],
})
operation('put', '/admin/delivery/zones/{id}/areas', {
  ...adminDelivery,
  summary: 'Replace zone area mappings atomically',
  validator: delivery.zoneAreasValidator,
  input: 'ZoneAreasInput',
  schema: object({ data: object({ zone: ref('DeliveryZone'), areaIds: array(id) }) }),
  errors: [404, 409],
  description:
    'At most 500 unique area IDs. Each area maps directly to one zone. Remove an existing mapping before assigning the area to another zone. Descendant overrides are allowed. [] clears mappings.',
})
const adminTaxes = { guard: 'admin' as const, tag: 'Admin taxes' }
operation('get', '/admin/tax-classes', {
  ...adminTaxes,
  summary: 'List tax classes',
  query: catalog.paginationValidator,
  schema: page('TaxClass'),
})
operation('post', '/admin/tax-classes', {
  ...adminTaxes,
  summary: 'Create tax class',
  input: 'TaxClassCreateInput',
  status: 201,
  schema: envelope('taxClass', ref('TaxClass')),
  errors: [409],
})
operation('patch', '/admin/tax-classes/{id}', {
  ...adminTaxes,
  summary: 'Edit tax class',
  validator: taxes.taxClassUpdateValidator,
  input: 'TaxClassUpdateInput',
  schema: envelope('taxClass', ref('TaxClass')),
  errors: [404, 409],
})
operation('delete', '/admin/tax-classes/{id}', {
  ...adminTaxes,
  summary: 'Delete unused tax class and its rates',
  validator: catalog.idValidator,
  status: 204,
  errors: [404, 409],
})
operation('get', '/admin/tax-classes/{id}/rates', {
  ...adminTaxes,
  summary: 'List tax rate schedules',
  validator: catalog.idValidator,
  query: taxes.taxRateListValidator,
  schema: page('TaxRate'),
  errors: [404],
})
operation('post', '/admin/tax-classes/{id}/rates', {
  ...adminTaxes,
  summary: 'Create tax rate schedule',
  validator: taxes.taxRateCreateValidator,
  input: 'TaxRateCreateInput',
  status: 201,
  schema: envelope('rate', ref('TaxRate')),
  errors: [404, 409],
  description:
    'Rates use basis points: 100 = 1%. No real rate is assumed. ISO dates normalize to UTC at second precision. Effective windows are [start,end); null end means indefinite. Active windows within a class cannot overlap. Inclusive tax is disclosed without adding it again.',
})
operation('patch', '/admin/tax-classes/{id}/rates/{rateId}', {
  ...adminTaxes,
  summary: 'Edit tax rate schedule',
  validator: taxes.taxRateUpdateValidator,
  input: 'TaxRateUpdateInput',
  schema: envelope('rate', ref('TaxRate')),
  errors: [404, 409],
})
operation('delete', '/admin/tax-classes/{id}/rates/{rateId}', {
  ...adminTaxes,
  summary: 'Deactivate tax rate schedule',
  validator: taxes.taxRateIdValidator,
  status: 204,
  errors: [404],
})
operation('post', '/checkout/quote', {
  summary: 'Quote current cart with delivery and tax',
  throttled: true,
  tag: 'Checkout quote',
  input: 'QuoteInput',
  schema: envelope('quote', ref('CheckoutQuote')),
  errors: [404],
  credentials: true,
  description:
    'Limited to 60 requests per minute per IP. Supply exactly one zoneId, areaId or saved addressId. A zoneId quotes the configured COD rate and does not require geographic IDs. Saved addresses require the owning customer session. Uses the current signed guest/customer cart; ignores client totals, prices and ownership IDs. Revalidates visibility, quantities and availability. BigInt calculations, half-up tax rounding per line, free delivery based on merchandise subtotal. Missing/ambiguous tax configuration fails safely with 503. Total must fit the supported money bound. No order, payment or stock reservation is created. Quote is informational and must be revalidated at future order placement. Coupons, payment methods and fulfillment remain deferred.',
  example: { areaId: 1 },
})
operation('get', '/products/{slug}/recommendations', {
  summary: 'Get related products from the same category',
  tag: 'Public catalog',
  validator: catalog.recommendationValidator,
  query: catalog.recommendationValidator,
  schema: envelope('products', array(ref('Product'))),
  errors: [404],
  description:
    'Newest publicly visible products in the same category, excluding the current product. limit defaults to 8 and is capped at 20. Out-of-stock products remain browsable. No browsing history is stored.',
})

operation('get', '/products/{slug}/reviews', {
  summary: 'List approved verified-purchase reviews',
  tag: 'Reviews',
  validator: engagement.reviewListValidator,
  query: engagement.reviewListValidator,
  schema: page('Review'),
  errors: [404],
  description:
    'Publicly visible products only. Rating and newest/highest/lowest sorting are supported. Reviewer identity, purchase IDs and moderation notes are never public.',
})
operation('get', '/products/{slug}/reviews/summary', {
  summary: 'Get approved review rating summary',
  tag: 'Reviews',
  validator: catalog.slugValidator,
  schema: envelope('summary', ref('ReviewSummary')),
  errors: [404],
})
const customerReviews = { guard: 'customer' as const, tag: 'Reviews' }
operation('get', '/account/reviews', {
  ...customerReviews,
  summary: 'List own reviews and moderation status',
  query: catalog.paginationValidator,
  schema: page('OwnReview'),
})
operation('post', '/account/reviews', {
  ...customerReviews,
  summary: 'Review a delivered purchase',
  input: 'ReviewCreateInput',
  status: 201,
  schema: envelope('review', ref('OwnReview')),
  errors: [404, 409],
  throttled: true,
  description:
    'One review per order item. The order must belong to this customer and be delivered. Product ID and verified-purchase flag are derived on the server. New reviews await moderation. Maximum ten review writes/minute/IP.',
})
operation('patch', '/account/reviews/{id}', {
  ...customerReviews,
  summary: 'Edit own review and resubmit for moderation',
  validator: engagement.reviewUpdateValidator,
  input: 'ReviewUpdateInput',
  schema: envelope('review', ref('OwnReview')),
  errors: [404],
  throttled: true,
  description:
    'Every edit resets status to pending and removes the previous moderation decision. Moderation notes are internal.',
})
operation('post', '/reviews/{id}/reports', {
  ...customerReviews,
  summary: 'Report an approved review',
  validator: engagement.reviewReportValidator,
  input: 'ReviewReportInput',
  status: 201,
  schema: envelope('report', ref('ReportReceipt')),
  errors: [404],
  throttled: true,
  description:
    'One report per customer/review; repeats return the existing receipt. Does not automatically hide a review.',
})
const moderation = {
  guard: 'admin' as const,

  tag: 'Review moderation',
}
operation('get', '/admin/reviews', {
  ...moderation,
  summary: 'List reviews for moderation',
  query: engagement.moderationListValidator,
  schema: page('AdminReview'),
})
operation('patch', '/admin/reviews/{id}/moderation', {
  ...moderation,
  summary: 'Approve or reject a review',
  validator: engagement.reviewModerationValidator,
  input: 'ReviewModerationInput',
  schema: envelope('review', ref('AdminReview')),
  errors: [404],
  description: 'Reviewer identity is the admin session. A note is required. Decisions are audited.',
})
operation('get', '/admin/review-reports', {
  ...moderation,
  summary: 'List review reports',
  query: engagement.reportListValidator,
  schema: page('ReviewReport'),
})
operation('patch', '/admin/review-reports/{id}', {
  ...moderation,
  summary: 'Resolve or dismiss a review report',
  validator: engagement.reportDecisionValidator,
  input: 'ReportDecisionInput',
  schema: envelope('report', ref('ReviewReport')),
  errors: [404, 409],
  description:
    'Resolving rejects the reported review atomically. Dismissing leaves its publication status unchanged. Repeating the same decision is idempotent; conflicting decisions are rejected.',
})
const ticketAccess =
  'Customer tickets require their owning customer session. Guest tickets require X-Ticket-Token, returned once when created. A public UUID or matching email alone never grants access. Internal admin notes and actor IDs are never returned to customers. Cache-Control: no-store.'
operation('post', '/support/tickets', {
  summary: 'Open a customer or guest support ticket/complaint',
  tag: 'Support',
  input: 'TicketCreateInput',
  status: 201,
  schema: object({ data: object({ ticket: ref('SupportTicket'), accessCredential: text }) }),
  throttled: true,
  credentials: true,
  errors: [404],
  description:
    ticketAccess +
    ' Guest contact name/email are required. Customer contact is derived from the session. Linking an order requires ownership; guests must provide its orderAccessCredential. Three new tickets/minute/IP; at most ten open customer tickets.',
})
operation('get', '/account/support/tickets', {
  guard: 'customer',
  summary: 'List own support tickets',
  tag: 'Support',
  query: engagement.ticketListValidator,
  schema: page('SupportTicket'),
})
operation('get', '/support/tickets/{publicId}', {
  summary: 'Read an authorized support ticket',
  tag: 'Support',
  validator: engagement.ticketIdValidator,
  schema: envelope('ticket', ref('SupportTicket')),
  errors: [404],
  description: ticketAccess,
})
operation('get', '/support/tickets/{publicId}/messages', {
  summary: 'Read public replies on an authorized ticket',
  tag: 'Support',
  validator: engagement.ticketIdValidator,
  query: engagement.ticketMessagesValidator,
  schema: page('SupportMessage'),
  errors: [404],
  description: ticketAccess + ' Replies are paginated, oldest first.',
})
operation('post', '/support/tickets/{publicId}/messages', {
  summary: 'Reply to an authorized support ticket',
  tag: 'Support',
  validator: engagement.supportMessageValidator,
  input: 'SupportMessageInput',
  status: 201,
  schema: envelope('message', ref('SupportMessage')),
  errors: [404],
  throttled: true,
  description:
    ticketAccess +
    ' Replies reopen closed tickets. Twenty replies/minute/IP. Maximum 1000 messages per ticket.',
})
for (const [path, method] of [
  ['/support/tickets/{publicId}', 'get'],
  ['/support/tickets/{publicId}/messages', 'get'],
  ['/support/tickets/{publicId}/messages', 'post'],
] as const) {
  const entry = paths[`/api/v1${path}`]![method]!
  entry.parameters ??= []
  entry.parameters.push({
    name: 'X-Ticket-Token',
    in: 'header',
    required: false,
    schema: {
      type: 'string',
      pattern: '^[a-f0-9]{64}$',
      description: 'Required for guest tickets; not required for the owning customer session.',
    },
  })
  entry.security = [
    { sessionCookie: [], ...(method === 'post' ? { csrfToken: [] } : {}) },
    { ticketCredential: [], ...(method === 'post' ? { csrfToken: [] } : {}) },
  ]
}
const adminSupport = { guard: 'admin' as const, tag: 'Admin support' }
operation('get', '/admin/support/tickets', {
  ...adminSupport,
  summary: 'List customer and guest support tickets',
  query: engagement.ticketListValidator,
  schema: page('AdminSupportTicket'),
})
operation('get', '/admin/support/tickets/{publicId}', {
  ...adminSupport,
  summary: 'Get support ticket and contact details',
  validator: engagement.ticketIdValidator,
  schema: envelope('ticket', ref('AdminSupportTicket')),
  errors: [404],
})
operation('patch', '/admin/support/tickets/{publicId}', {
  ...adminSupport,
  summary: 'Assign, close or reopen a support ticket',
  validator: engagement.ticketUpdateValidator,
  input: 'TicketUpdateInput',
  schema: envelope('ticket', ref('AdminSupportTicket')),
  errors: [404],
  description: 'Assignees must be active staff with support_ticket.view. Changes are audited.',
})
operation('get', '/admin/support/tickets/{publicId}/messages', {
  ...adminSupport,
  summary: 'Read replies including internal notes',
  validator: engagement.ticketIdValidator,
  query: engagement.ticketMessagesValidator,
  schema: page('AdminSupportMessage'),
  errors: [404],
})
operation('post', '/admin/support/tickets/{publicId}/messages', {
  ...adminSupport,
  summary: 'Reply publicly or add an internal note',
  validator: engagement.adminSupportMessageValidator,
  input: 'AdminSupportMessageInput',
  status: 201,
  schema: envelope('message', ref('AdminSupportMessage')),
  errors: [404],
  description:
    'isInternal defaults false. Internal notes remain invisible to customer/guest routes. Public replies reopen a closed ticket.',
})
const management = { guard: 'admin' as const, tag: 'Staff and roles' }
const ownerOnly =
  'Mutations additionally require an active superadmin. Requests cannot grant themselves privileges through profile fields. The last active superadmin cannot be suspended, deleted or demoted. Changes are audited.'
operation('get', '/admin/staff', {
  ...management,
  summary: 'List active and suspended staff accounts',
  query: catalog.paginationValidator,
  schema: page('Staff'),
})
operation('post', '/admin/staff', {
  ...management,
  summary: 'Create staff account without owner privileges',
  input: 'StaffCreateInput',
  status: 201,
  schema: envelope('staff', ref('Staff')),
  errors: [409],
  description:
    ownerOnly +
    ' Initial password must have at least 12 characters and is never returned. Use the recovery flow for later resets.',
})
operation('patch', '/admin/staff/{id}', {
  ...management,
  summary: 'Edit staff status or owner privileges',
  validator: administration.staffUpdateValidator,
  input: 'StaffUpdateInput',
  schema: envelope('staff', ref('Staff')),
  errors: [404, 409],
  description: ownerOnly,
})
operation('delete', '/admin/staff/{id}', {
  ...management,
  summary: 'Soft-delete staff account',
  validator: catalog.idValidator,
  status: 204,
  errors: [404, 409],
  description: ownerOnly + ' Signed-in admins cannot delete themselves. Email remains reserved.',
})
operation('put', '/admin/staff/{id}/roles', {
  ...management,
  summary: 'Replace staff role assignments',
  validator: administration.staffRolesValidator,
  input: 'StaffRolesInput',
  schema: envelope('staff', ref('Staff')),
  errors: [404],
  description: ownerOnly + ' Up to twenty unique roles; [] removes assignments.',
})
operation('get', '/admin/roles', {
  ...management,
  summary: 'List roles and permission grants',
  query: catalog.paginationValidator,
  schema: page('Role'),
})
operation('post', '/admin/roles', {
  ...management,
  summary: 'Create custom role',
  input: 'RoleCreateInput',
  status: 201,
  schema: envelope('role', ref('Role')),
  errors: [409],
  description: ownerOnly,
})
operation('patch', '/admin/roles/{id}', {
  ...management,
  summary: 'Edit a custom role',
  validator: administration.roleUpdateValidator,
  input: 'RoleUpdateInput',
  schema: envelope('role', ref('Role')),
  errors: [404, 409],
  description: ownerOnly + ' Seeded system roles are immutable.',
})
operation('delete', '/admin/roles/{id}', {
  ...management,
  summary: 'Delete unused custom role',
  validator: catalog.idValidator,
  status: 204,
  errors: [404, 409],
  description: ownerOnly + ' Assigned roles and seeded system roles cannot be deleted.',
})
operation('put', '/admin/roles/{id}/permissions', {
  ...management,
  summary: 'Replace custom role permission grants',
  validator: administration.rolePermissionsValidator,
  input: 'RolePermissionsInput',
  schema: envelope('role', ref('Role')),
  errors: [404, 409],
  description:
    ownerOnly + ' Permissions must come from the existing catalog. Seeded roles are immutable.',
})
operation('get', '/admin/permissions', {
  ...management,
  summary: 'List the fixed permission catalog',
  query: catalog.paginationValidator,
  schema: page('Permission'),
})
const securityGate =
  'Requires ACCOUNT_SECURITY_ENABLED=true after applying the two approved account-security migrations. Disabled deployments return 503 ACCOUNT_SECURITY_DISABLED. Existing sessions must sign in again on activation. Production admin login and sessions require security activation; disabling the flag cannot bypass MFA in production. Ten security requests/minute/IP; MFA additionally limits failed attempts to five/15 minutes/account.'
for (const prefix of ['', '/admin']) {
  operation('post', `${prefix}/auth/password/forgot`, {
    summary: `Request ${prefix ? 'admin' : 'customer'} password recovery`,
    tag: 'Account security',
    input: 'RecoveryRequestInput',
    status: 202,
    schema: ref('AccountAcknowledgement'),
    throttled: true,
    description:
      securityGate +
      ' Same acknowledgement for unknown, inactive and eligible accounts. Tokens expire after one hour; three requests/15 minutes/email. Tokens are hashed in their table; mail outbox payloads are encrypted. Development mailbox delivery uses account:deliver-mail. Production email delivery is unconfigured and returns 503 uniformly.',
  })
  operation('post', `${prefix}/auth/password/reset`, {
    summary: `Reset ${prefix ? 'admin' : 'customer'} password with a single-use token`,
    tag: 'Account security',
    input: prefix ? 'AdminPasswordResetInput' : 'PasswordResetInput',
    status: 204,
    throttled: true,
    description:
      securityGate +
      ' Password confirmation must match. Consumes the token atomically, invalidates other action tokens and revokes all sessions for that account. Admin MFA remains enabled after password reset.',
  })
}
operation('post', '/account/email/verification', {
  guard: 'customer',
  summary: 'Request verification email for signed-in customer',
  tag: 'Account security',
  status: 202,
  schema: ref('AccountAcknowledgement'),
  throttled: true,
  description:
    securityGate +
    ' Uses the current customer email; no recipient is accepted from the request. Tokens expire after 24 hours. Production mail delivery remains unconfigured.',
})
const customerMobileGate =
  'Development SMS only, after approved schema activation. Challenges expire after ten minutes and are single-use.'
operation('get', '/auth/customer-options', {
  tag: 'Customer account',
  summary: 'Read customer sign-in and recovery availability',
  schema: object({
    data: object({
      mobileEnabled: { type: 'boolean' },
      securityEnabled: { type: 'boolean' },
      emailRecoveryEnabled: { type: 'boolean' },
    }),
  }),
})
for (const [path, summary, input, guard] of [
  [
    '/auth/mobile/challenges',
    'Request a mobile sign-up or reset code',
    'StartPublicPhoneInput',
    undefined,
  ],
  [
    '/account/mobile/challenges',
    'Request verification for a new mobile number',
    'StartPhoneChangeInput',
    'customer',
  ],
] as const) {
  operation('post', path, {
    tag: 'Account security',
    summary,
    input,
    guard,
    status: 202,
    throttled: true,
    schema: object({ data: object({ challengeId: string }) }),
    description:
      customerMobileGate +
      ' Public requests give the same response shape for eligible and ineligible numbers.',
  })
}
for (const [path, summary, input, guard] of [
  [
    '/auth/mobile/reset',
    'Reset a customer password using a mobile code',
    'PhonePasswordResetInput',
    undefined,
  ],
  [
    '/account/mobile/confirm',
    'Confirm a new mobile number with a code and current password',
    'ConfirmPhoneChangeInput',
    'customer',
  ],
  [
    '/account/password/change',
    'Change your customer password',
    'CustomerPasswordChangeInput',
    'customer',
  ],
] as const) {
  operation('post', path, {
    tag: 'Account security',
    summary,
    input,
    guard,
    status: 204,
    throttled: true,
    description:
      (path === '/account/password/change' ? securityGate : customerMobileGate) +
      ' Successful changes invalidate existing customer sessions.',
  })
}
operation('post', '/auth/email/verify', {
  summary: 'Verify customer email with a single-use token',
  tag: 'Account security',
  input: 'VerificationTokenInput',
  status: 204,
  throttled: true,
  description:
    securityGate + ' Token is bound to the original account, email and security version.',
})
operation('post', '/admin/auth/mfa', {
  summary: 'Complete the pending admin login challenge',
  tag: 'Admin MFA',
  input: 'MfaChallengeInput',
  schema: envelope('admin', ref('Admin')),
  throttled: true,
  credentials: true,
  description:
    securityGate +
    ' First call admin login with email/password and preserve its session cookie. A 202 response means no admin guard has been authenticated. Challenge expires in five minutes. Accepts an authenticator code or one unused recovery code. TOTP counters cannot be replayed.',
})
const adminMfa = { guard: 'admin' as const, tag: 'Admin MFA', throttled: true }
operation('get', '/admin/account/mfa', {
  ...adminMfa,
  summary: 'Read own MFA status',
  schema: envelope('mfa', ref('MfaStatus')),
  description: securityGate,
})
operation('post', '/admin/account/mfa/setup', {
  ...adminMfa,
  summary: 'Begin authenticator enrollment',
  input: 'MfaSetupInput',
  schema: envelope('setup', ref('MfaSetup')),
  errors: [409],
  description:
    securityGate +
    ' Requires the current password. Enrollment secret is returned only for setup and stored encrypted. It expires after ten minutes. No QR-generation package is installed; import otpauthUri or enter secret in your authenticator.',
})
operation('post', '/admin/account/mfa/confirm', {
  ...adminMfa,
  summary: 'Confirm authenticator enrollment',
  input: 'MfaConfirmInput',
  schema: ref('RecoveryCodes'),
  description:
    securityGate +
    ' Requires current password and a valid six-digit TOTP. Returns ten recovery codes once. Stores only their hashes. Revokes other admin sessions and updates the current verified session.',
})
operation('delete', '/admin/account/mfa', {
  ...adminMfa,
  summary: 'Disable own authenticator',
  input: 'MfaCredentialInput',
  status: 204,
  errors: [409],
  description:
    securityGate +
    ' Requires current password plus a fresh TOTP or recovery code. Revokes other admin sessions.',
})
operation('post', '/admin/account/mfa/recovery-codes', {
  ...adminMfa,
  summary: 'Replace own recovery codes',
  input: 'MfaCredentialInput',
  schema: ref('RecoveryCodes'),
  errors: [409],
  description:
    securityGate +
    ' Requires current password plus a fresh factor. Replaces every previous recovery code and revokes other sessions. Codes are returned only once.',
})
paths['/api/v1/admin/auth/login']!.post!.responses[202] = json(
  'Password accepted; MFA is required before admin access.',
  envelope('mfaRequired', { type: 'boolean', const: true })
)
paths['/api/v1/admin/auth/login']!.post!.description +=
  ' When account security is activated and MFA is enrolled, returns 202 with data.mfaRequired=true instead of an authenticated admin session. Complete /api/v1/admin/auth/mfa with the same cookie.'
operation('get', '/discovery/new-arrivals', {
  summary: 'List newest published arrivals',
  tag: 'Discovery',
  query: catalog.paginationValidator,
  schema: page('Product'),
})
operation('get', '/discovery/best-sellers', {
  summary: 'List products ranked by delivered purchase quantity',
  tag: 'Discovery',
  query: catalog.paginationValidator,
  schema: page('Product'),
  description:
    'Only delivered orders count. Returns no fabricated rankings when there are no delivered purchases. Public visibility rules still apply. Returns/refund-adjusted rankings remain deferred.',
})
operation('get', '/products/{slug}/frequently-bought-together', {
  summary: 'Get curated complementary products',
  tag: 'Discovery',
  validator: catalog.slugValidator,
  schema: envelope('products', array(ref('Product'))),
  errors: [404],
  description:
    'Maintains curated order and hides unavailable catalog entries. This is a product association; no bundle pricing or automatic cart addition occurs.',
})
operation('get', '/discovery/popular-searches', {
  summary: 'Get consented popular search terms',
  tag: 'Discovery',
  schema: envelope('searches', array(object({ term: string, count: quantity }))),
  description:
    'Last thirty days. At least five recorded successful searches per term. No user or session identifiers are stored. Obvious email, URL and long-number terms are not retained.',
})
operation('post', '/discovery/search', {
  summary: 'Search products and optionally record anonymous search metrics',
  tag: 'Discovery',
  input: 'SearchInput',
  schema: page('Product'),
  errors: [409],
  throttled: true,
  description:
    'Search works without consent. Records a metric only with consent=true, an eventId UUID and a retainable term. Counts are computed by the server; client result counts are ignored. Repeated event IDs are idempotent; using an ID for another term is 409. Thirty requests/minute/IP. No IP, account or session IDs are persisted in search events. Schedule discovery:prune-searches to remove events older than ninety days.',
})
operation('get', '/admin/discovery/search-metrics', {
  guard: 'admin',

  summary: 'Read aggregate search/no-result metrics',
  tag: 'Discovery',
  query: discovery.searchMetricsValidator,
  schema: envelope('metrics', ref('SearchMetrics')),
  description:
    'One to ninety days, default thirty. Popular terms require at least five consented events. Metrics describe sampled consented searches, not all browsing.',
})
operation('get', '/admin/products/{id}/relationships/{kind}', {
  guard: 'admin',

  summary: 'Get curated product relationships',
  tag: 'Discovery',
  validator: discovery.relationshipIdValidator,
  schema: envelope('productIds', array(id)),
  errors: [404],
})
operation('put', '/admin/products/{id}/relationships/{kind}', {
  guard: 'admin',

  summary: 'Replace ordered curated product relationships',
  tag: 'Discovery',
  validator: discovery.relationshipsValidator,
  input: 'RelationshipsInput',
  schema: envelope('productIds', array(id)),
  errors: [404],
  description:
    'kind is related or frequently_bought_together. At most twenty distinct products; self references and missing/deleted products are rejected. [] clears the association. Related products take priority over category fallback recommendations.',
})
paths['/api/v1/products/{slug}/recommendations']!.get!.description =
  'Curated related products first, then newest visible same-category fallback without duplicates. Excludes the source product. Maximum twenty.'
paths['/api/v1/products']!.get!.description +=
  ' Filters include active collection slug, onSale, minRating and attributeValueIds. Attribute values OR within one attribute and AND across attributes; all selected option groups, price and stock constraints must match the same active variant. Unknown option IDs return no matches. Rating filters/sorts use approved reviews only. best_selling counts delivered orders only.'

const orderSummary = {
  publicId: { type: 'string', format: 'uuid' } as Schema,
  orderNo: string,
  currency: { type: 'string', const: 'BDT' } as Schema,
  subtotal: money,
  discount: money,
  deliveryFee: money,
  tax: money,
  total: money,
  status: {
    type: 'string',
    enum: [
      'pending_confirmation',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'delivery_failed',
    ],
  } as Schema,
  paymentStatus: string,
  reservationExpiresAt: date,
  placedAt: date,
  confirmedAt: date,
  cancelledAt: date,
}
const orderHistory = { fromStatus: text, toStatus: string, createdAt: date }
const orderDetail = {
  ...orderSummary,
  canCancel: { type: 'boolean' } as Schema,
  paymentMethodKind: text,
  contact: object({ name: string, phone: string, alternatePhone: string, email: string }, [
    'name',
    'phone',
  ]),
  shipping: object(
    {
      areaId: id,
      addressLine: string,
      district: string,
      landmark: string,
      postalCode: string,
      instructions: string,
      areaPath: array(object({ id, name: string })),
    },
    ['addressLine', 'areaPath']
  ),
  delivery: object({ zoneId: id, name: string, minDays: quantity, maxDays: quantity, fee: money }),
  items: array(
    object({
      id,
      productId: id,
      variantId: id,
      productName: string,
      sku: string,
      options: array(object({ name: string, value: string })),
      unitPrice: money,
      quantity: { ...quantity, minimum: 1 },
      discount: money,
      tax: money,
      taxDetails: object({
        rateBps: quantity,
        inclusive: { type: 'boolean' },
        includedTax: money,
        name: text,
      }),
      lineTotal: money,
    })
  ),
  history: array(object(orderHistory)),
}
Object.assign(schemas, {
  ClaimOrderInput: requestSchema(orders.claimOrderValidator),
  PlaceOrderInput: requestSchema(orders.placeOrderValidator),
  TrackOrderInput: requestSchema(orders.trackOrderValidator),
  CancelOrderInput: requestSchema(orders.cancelOrderValidator),
  AdminOrderStatusInput: requestSchema(orders.adminOrderStatusValidator),
  AdminOrderActionInput: requestSchema(orders.adminOrderActionValidator),
  OrderSummary: object(orderSummary),
  OrderDetail: object(
    orderDetail,
    Object.keys(orderDetail).filter((key) => key !== 'canCancel' && key !== 'paymentMethodKind')
  ),
  AdminOrderSummary: object({ ...orderSummary, id, contact: orderDetail.contact, updatedAt: date }),
  AdminOrderDetail: object(
    {
      ...orderDetail,
      id,
      userId: { anyOf: [id, { type: 'null' }] },
      updatedAt: date,
      paymentResolutionRequired: { type: 'boolean' },
      history: array(
        object({
          ...orderHistory,
          id: string,
          note: text,
          actorType: string,
          actorAdminId: { anyOf: [id, { type: 'null' }] },
          actorUserId: { anyOf: [id, { type: 'null' }] },
          systemAction: text,
        })
      ),
    },
    [
      ...Object.keys(orderDetail).filter(
        (key) => key !== 'canCancel' && key !== 'paymentMethodKind'
      ),
      'id',
      'userId',
      'updatedAt',
      'paymentResolutionRequired',
    ]
  ),
})
operation('get', '/checkout/delivery-rates', {
  summary: 'List active COD delivery rates',
  tag: 'Orders',
  schema: envelope('zones', array(ref('DeliveryZone'))),
  description: 'Returns the configured rates for written-address checkout.',
})
operation('get', '/checkout/payment-methods', {
  summary: 'List currently available COD checkout methods',
  tag: 'Orders',
  schema: envelope(
    'methods',
    array(object({ id, code: string, name: string, kind: { type: 'string', const: 'cod' } }))
  ),
  description:
    'Returns active COD methods only. An empty list means checkout is not configured; no payment method is created automatically.',
})
operation('post', '/orders', {
  summary: 'Place a COD order and deduct stock',
  tag: 'Orders',
  input: 'PlaceOrderInput',
  validator: orders.placeOrderValidator,
  status: 201,
  schema: object({
    data: object({
      order: ref('OrderDetail'),
      accessCredential: { type: ['string', 'null'], pattern: '^[a-f0-9]{64}$' },
    }),
  }),
  errors: [404, 409],
  throttled: true,
  description:
    'Customer session is optional; guests keep their CSRF session and guest-cart cookie across retries. COD only, initially unpaid. Send the same idempotencyKey and normalized contents on retries; successful replays return the original order and credential with 201 without deducting stock again. Different contents return 409. Prices, tax, sale windows, visibility, stock, minimum quantities and delivery are checked by the server. Only the credential hash is stored. Keep the returned guest credential private; account orders use their owner session and return null here. Cart contents are preserved: the frontend may clear purchased lines after success. Physical stock decreases once when the order is placed. Unconfirmed orders expire after a configurable window, 24 hours by default, and their stock is restored. No payment is collected. Limit 10/minute/IP.',
})
const orderAccess =
  'Owner customer session OR X-Order-Token for a guest order is required. Accepts a public UUID or case-insensitive order reference. The reference requires verification. No tokens belong in URLs. Private responses use Cache-Control: no-store. Limit 30/minute/IP shared with cancellation.'
for (const method of ['get', 'post'] as const) {
  const path = method === 'get' ? '/orders/{publicId}' : '/orders/{publicId}/cancel'
  operation(method, path, {
    summary:
      method === 'get'
        ? 'Read an owned or credential-protected guest order'
        : 'Cancel an owned or credential-protected guest order',
    tag: 'Orders',
    validator: method === 'get' ? orders.orderAccessValidator : orders.cancelOrderValidator,
    ...(method === 'post' ? { input: 'CancelOrderInput' } : {}),
    schema: envelope('order', ref('OrderDetail')),
    errors: [401, 404, 409],
    throttled: true,
    description:
      orderAccess +
      (method === 'post'
        ? ' Customer and guest cancellation is allowed only in pending_confirmation. Repeats are safe; active holds release once and consumed stock restores once. Received funds are flagged for resolution; no refund is performed. Customer-facing history excludes staff notes and actor IDs.'
        : ''),
  })
  const entry = paths[`/api/v1${path}`]![method]!
  const headers = orders.orderHeadersValidator.toJSONSchema().properties?.headers
  const credentialSchema =
    headers && typeof headers === 'object' ? headers.properties?.['x-order-token'] : undefined
  entry.parameters ??= []
  entry.parameters.push({
    name: 'X-Order-Token',
    in: 'header',
    required: false,
    schema: typeof credentialSchema === 'object' ? credentialSchema : { type: 'string' },
  })
  entry.security =
    method === 'get'
      ? [{ sessionCookie: [] }, { orderCredential: [] }]
      : [
          { sessionCookie: [], csrfToken: [] },
          { orderCredential: [], csrfToken: [] },
        ]
}
operation('post', '/account/orders/claim', {
  tag: 'Customer orders',
  summary: 'Claim a guest order with its private credential and verified contact',
  guard: 'customer',
  throttled: true,
  errors: [404],
  input: 'ClaimOrderInput',
  schema: envelope('order', ref('OrderDetail')),
  description:
    'Requires the original private order credential and a matching verified account phone or email. Claiming preserves order snapshots and prevents further guest access.',
})
operation('post', '/account/orders/track', {
  summary: 'Track a signed-in customer order by reference and phone',
  tag: 'Orders',
  guard: 'customer',
  input: 'TrackOrderInput',
  validator: orders.trackOrderValidator,
  schema: envelope('order', ref('OrderDetail')),
  errors: [404],
  throttled: true,
  description:
    'Requires the owning customer session and CSRF. The order reference and normalized primary order phone must both match. Unknown orders, wrong numbers and non-owner orders return the same 404.',
})
operation('get', '/account/orders', {
  summary: 'List the signed-in customer’s orders',
  tag: 'Orders',
  guard: 'customer',
  query: orders.orderListValidator,
  throttled: true,
  schema: page('OrderSummary'),
  description:
    'Only this customer’s orders. Paginated, newest first; optional status and exact normalized Bangladesh phone filters. Phone search is scoped to the signed-in owner and limited to 30 requests per minute per IP. Contact/address and staff notes are omitted.',
})
const adminOrders = { tag: 'Admin orders', guard: 'admin' as const }
operation('get', '/admin/orders', {
  ...adminOrders,
  summary: 'List and search orders',
  query: orders.adminOrderListValidator,
  schema: page('AdminOrderSummary'),
  description:
    'Paginated newest first. Filter status and inclusive Bangladesh dates from/to; q matches order reference, customer name or contact phone. No guest credentials or hashes are returned.',
})
operation('get', '/admin/orders/{id}', {
  ...adminOrders,
  summary: 'Read order snapshots and internal status history',
  validator: orders.adminOrderIdValidator,
  schema: envelope('order', ref('AdminOrderDetail')),
  errors: [404],
})
operation('patch', '/admin/orders/{id}/status', {
  ...adminOrders,
  summary: 'Set a manual order status',
  input: 'AdminOrderStatusInput',
  validator: orders.adminOrderStatusValidator,
  schema: envelope('order', ref('AdminOrderDetail')),
  errors: [404, 409, 422],
  description:
    'Requires the admin session, order.update_status and CSRF. Confirmation additionally requires order.confirm and cancellation requires order.cancel. Pending → Confirmed → Shipping → Delivered. Cancellation requires a note and is allowed from Pending, Confirmed or Shipping. Delivered and Cancelled are terminal. The existing status values pending_confirmation and shipped represent Pending and Shipping.',
})
for (const [action, summary, description] of [
  [
    'confirm',
    'Confirm an order',
    'pending_confirmation → confirmed. Requires live and complete inventory allocations. COD stock deducted at placement is unchanged. Legacy active reservations are consumed once. COD remains unpaid. An already-confirmed retry is safe.',
  ],
  [
    'process',
    'Begin processing a confirmed order',
    'confirmed → processing. Requires a note; repeated processing is safe. Legacy processing alias for Confirmed. Use the status endpoint to begin shipping.',
  ],
  [
    'cancel',
    'Cancel an eligible order',
    'pending_confirmation, confirmed, processing or shipped → cancelled. Requires a note. Active holds release; consumed stock restores once with a movement. Repeated cancellation is safe. No payment collection/refund occurs.',
  ],
] as const) {
  operation('post', `/admin/orders/{id}/${action}`, {
    ...adminOrders,
    summary,
    description,
    validator:
      action === 'confirm' ? orders.adminOrderIdValidator : orders.adminOrderActionValidator,
    ...(action === 'confirm' ? {} : { input: 'AdminOrderActionInput' }),
    schema: envelope('order', ref('AdminOrderDetail')),
    errors: [404, 409],
  })
}

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'ChinaShop API',
    version: '1.0.0',
    description:
      'Accounts, catalog, inventory and orders API. Request schemas come from live VineJS validators. Extra request fields are discarded. Prices are integer poisha (BDT), represented as strings.\n\nBrowser authentication uses separate customer/admin guards in one HTTP-only session cookie. In Swagger UI: use signup/customer login or admin login, then call the protected endpoints. The browser sends the cookie; do not paste a bearer token. CSRF is required for every modifying request and attached automatically by this UI. Production requires HTTPS with same-site cookies.\n\nMedia, attributes, curated collections, guest/customer carts, wishlists, checkout quotes, addresses, delivery/tax configuration and discovery are supported. COD order placement deducts stock; private guest tracking and customer/admin order management are supported. Payment collection, advance payments and fulfillment HTTP APIs remain deferred.',
  },
  servers: [{ url: '/', description: 'This API origin' }],
  tags: [
    'Customer authentication',
    'Customer account',
    'Admin authentication',
    'Admin account',
    'Public catalog',
    'Admin catalog',
    'Admin products',
    'Admin variants',
    'Admin inventory',
    'Admin attributes',
    'Admin collections',
    'Admin product media',
    'Cart',
    'Wishlist',
    'Recently viewed',
    'Customer addresses',
    'Delivery',
    'Admin delivery',
    'Admin taxes',
    'Checkout quote',
    'Reviews',
    'Review moderation',
    'Support',
    'Admin support',
    'Staff and roles',
    'Account security',
    'Admin MFA',
    'Discovery',
    'Orders',
    'Admin orders',
  ].map((name) => ({ name })),
  paths,
  components: {
    securitySchemes: {
      orderCredential: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Order-Token',
        description:
          'Private guest order credential returned on successful checkout/replay. A public order reference alone is insufficient. Customer account orders require the owner session.',
      },
      ticketCredential: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Ticket-Token',
        description:
          'Private guest support credential returned once on ticket creation. A UUID alone does not grant access.',
      },
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'adonis-session',
        description:
          'HTTP-only browser cookie set by signup/login. Swagger UI relies on the browser cookie jar; the Authorize dialog cannot set an HTTP-only cookie. Customer/admin guards are separate; each protected operation states its guard.',
      },
      csrfToken: {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-TOKEN',
        description:
          'Session-bound token from GET /api/v1/auth/csrf-token. Swagger UI fetches and attaches it automatically. Other clients must preserve the matching cookie.',
      },
    },
    schemas,
  },
}

schemas.HeroUpdateInput = requestSchema(heroUpdateValidator)
const heroResponse = envelope(
  'slides',
  array(object({ slot: id, title: string, linkUrl: string, imageUrl: string }))
)
operation('get', '/homepage/hero', {
  summary: 'List the six homepage slides',
  tag: 'Homepage',
  schema: heroResponse,
})
operation('get', '/homepage/hero/{slot}/image', {
  summary: 'Read the uploaded photo for a hero slide',
  tag: 'Homepage',
  validator: heroSlotValidator,
  errors: [404],
})
for (const mime of ['image/jpeg', 'image/png', 'image/webp']) {
  const response = paths['/api/v1/homepage/hero/{slot}/image']!.get!.responses['200']
  response.content ??= {}
  delete response.content['application/json']
  response.content[mime] = { schema: { type: 'string', format: 'binary' } }
}
operation('put', '/admin/homepage/hero/{slot}', {
  summary: 'Edit a homepage slide or replace its photo',
  tag: 'Admin homepage',
  guard: 'admin',

  input: 'HeroUpdateInput',
  validator: heroUpdateValidator,
  multipart: true,
  schema: heroResponse,
  description:
    'Slot 1 through 6 determines display order. Links must stay on the storefront. Optional replacement image must be JPEG, PNG or WebP, validated from file contents, up to 5 MB.',
})

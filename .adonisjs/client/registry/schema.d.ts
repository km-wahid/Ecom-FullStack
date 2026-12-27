/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractResponse } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'delivery.checkout_rates': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checkout/delivery-rates'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['checkoutRates']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['checkoutRates']>>>
    }
  }
  'orders.methods': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checkout/payment-methods'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['methods']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['methods']>>>
    }
  }
  'orders.store': {
    methods: ["POST"]
    pattern: '/api/v1/orders'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['placeOrderValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['placeOrderValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/orders/:publicId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/orders'))['orderAccessValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.cancel': {
    methods: ["POST"]
    pattern: '/api/v1/orders/:publicId/cancel'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['cancelOrderValidator']>>
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['cancelOrderValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.track': {
    methods: ["POST"]
    pattern: '/api/v1/account/orders/track'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['trackOrderValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['trackOrderValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['track']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['track']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.claim': {
    methods: ["POST"]
    pattern: '/api/v1/account/orders/claim'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['claimOrderValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['claimOrderValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['claim']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['claim']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/orders'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/orders'))['orderListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/orders'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/orders'))['adminOrderListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.admin_show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/orders/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/orders'))['adminOrderIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['adminShow']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['adminShow']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.update_status': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/orders/:id/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['adminOrderStatusValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['adminOrderStatusValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['updateStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['updateStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.confirm': {
    methods: ["POST"]
    pattern: '/api/v1/admin/orders/:id/confirm'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['adminOrderIdValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['adminOrderIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['confirm']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['confirm']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.process': {
    methods: ["POST"]
    pattern: '/api/v1/admin/orders/:id/process'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['adminOrderActionValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['adminOrderActionValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['process']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['process']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'orders.admin_cancel': {
    methods: ["POST"]
    pattern: '/api/v1/admin/orders/:id/cancel'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/orders'))['adminOrderActionValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/orders'))['adminOrderActionValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['adminCancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/orders/orders_controller').default['adminCancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer_mobile.options': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/customer-options'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['options']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['options']>>>
    }
  }
  'customer_mobile.start': {
    methods: ["POST"]
    pattern: '/api/v1/auth/mobile/challenges'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_mobile'))['startPublicPhoneValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_mobile'))['startPublicPhoneValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['start']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer_mobile.reset': {
    methods: ["POST"]
    pattern: '/api/v1/auth/mobile/reset'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_mobile'))['phonePasswordResetValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_mobile'))['phonePasswordResetValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['reset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['reset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer_mobile.start_change': {
    methods: ["POST"]
    pattern: '/api/v1/account/mobile/challenges'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_mobile'))['startPhoneChangeValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_mobile'))['startPhoneChangeValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['startChange']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['startChange']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer_mobile.confirm_change': {
    methods: ["POST"]
    pattern: '/api/v1/account/mobile/confirm'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_mobile'))['confirmPhoneChangeValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_mobile'))['confirmPhoneChangeValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['confirmChange']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['confirmChange']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'customer_mobile.change_password': {
    methods: ["POST"]
    pattern: '/api/v1/account/password/change'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/customer_mobile'))['customerPasswordChangeValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/customer_mobile'))['customerPasswordChangeValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['changePassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/customer_mobile_controller').default['changePassword']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'accounts.csrf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/csrf-token'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['csrf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['csrf']>>>
    }
  }
  'accounts.signup': {
    methods: ["POST"]
    pattern: '/api/v1/auth/signup'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').signupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').signupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['signup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['signup']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'accounts.login': {
    methods: ["POST"]
    pattern: '/api/v1/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').customerLoginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').customerLoginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['login']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'accounts.logout': {
    methods: ["DELETE"]
    pattern: '/api/v1/auth/session'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['logout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['logout']>>>
    }
  }
  'accounts.profile': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/profile'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['profile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['profile']>>>
    }
  }
  'accounts.update_profile': {
    methods: ["PATCH"]
    pattern: '/api/v1/account/profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').profileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').profileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['updateProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['updateProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'accounts.admin_login': {
    methods: ["POST"]
    pattern: '/api/v1/admin/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['adminLogin']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['adminLogin']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'accounts.admin_logout': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/auth/session'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['adminLogout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['adminLogout']>>>
    }
  }
  'accounts.update_admin_profile': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/account/profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').adminProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').adminProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['updateAdminProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['updateAdminProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'accounts.admin_profile': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/account/profile'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['adminProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/accounts_controller').default['adminProfile']>>>
    }
  }
  'categories.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'categories.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/categories/:slug'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').slugValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'brands.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/brands'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').productListValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products/:slug'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').slugValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'images.content': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products/:id/images/:imageId/content'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; imageId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/merchandising'))['imageIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['content']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['content']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/attributes'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/collections'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/collections/:slug'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').slugValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'images.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/products/:id/images'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['imageUploadValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['imageUploadValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'images.order': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/products/:id/images/order'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['imageOrderValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['imageOrderValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['order']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['order']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'images.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/products/:id/images/:imageId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['imageUpdateValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; imageId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['imageUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'images.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/products/:id/images/:imageId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['imageIdValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; imageId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['imageIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'images.preview': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/products/:id/images/:imageId/content'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; imageId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/merchandising'))['imageIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['preview']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/images_controller').default['preview']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'admin.attributes.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/attributes'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/attributes'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['attributeCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['attributeCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/attributes/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['attributeUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['attributeUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/attributes/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.store_value': {
    methods: ["POST"]
    pattern: '/api/v1/admin/attributes/:id/values'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['valueCreateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['valueCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['storeValue']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['storeValue']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.update_value': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/attributes/:id/values/:valueId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['valueUpdateValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; valueId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['valueUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['updateValue']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['updateValue']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.destroy_value': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/attributes/:id/values/:valueId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['valueIdValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; valueId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['valueIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['destroyValue']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['destroyValue']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.order_values': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/attributes/:id/values/order'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['valueOrderValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['valueOrderValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['orderValues']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['orderValues']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.assign_product': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/products/:id/attributes'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['productAttributesValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['productAttributesValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['assignProduct']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['assignProduct']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attributes.assign_variant': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/products/:id/variants/:variantId/attributes'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['variantAttributesValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; variantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['variantAttributesValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['assignVariant']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/attributes_controller').default['assignVariant']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/collections'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/collections'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['collectionCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['collectionCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.admin_show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/collections/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['adminShow']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['adminShow']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/collections/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['collectionUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['collectionUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/collections/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collections.replace': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/collections/:id/products'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/merchandising'))['collectionProductsValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/merchandising'))['collectionProductsValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['replace']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/collections_controller').default['replace']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'categories.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'categories.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/categories'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').createCategoryValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').createCategoryValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'categories.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/categories/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').updateCategoryValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').updateCategoryValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'categories.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/categories/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/categories_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'brands.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/brands'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'brands.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/brands'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').createBrandValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').createBrandValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'brands.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/brands/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').updateBrandValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').updateBrandValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'brands.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/brands/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/brands_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/products'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').adminProductListValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/products'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').createProductValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').createProductValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.admin_show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/products/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['adminShow']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['adminShow']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/products/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').updateProductValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').updateProductValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/products/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'variants.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/products/:id/variants'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').createVariantValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').createVariantValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/variants_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/variants_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'variants.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/products/:id/variants/:variantId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').updateVariantValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; variantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').updateVariantValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/variants_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/variants_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'variants.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/products/:id/variants/:variantId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').variantIdValidator)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; variantId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').variantIdValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/variants_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/variants_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'inventory.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/inventory/adjustments'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce').stockAdjustmentValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce').stockAdjustmentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/inventory/inventory_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/inventory/inventory_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'documentation.index': {
    methods: ["GET","HEAD"]
    pattern: '/docs'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['index']>>>
    }
  }
  'documentation.v1': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/docs'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['index']>>>
    }
  }
  'documentation.spec': {
    methods: ["GET","HEAD"]
    pattern: '/openapi.json'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['spec']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['spec']>>>
    }
  }
  'documentation.initializer': {
    methods: ["GET","HEAD"]
    pattern: '/docs/swagger-initializer.js'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['initializer']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['initializer']>>>
    }
  }
  'documentation.asset': {
    methods: ["GET","HEAD"]
    pattern: '/docs/assets/:file'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { file: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/documentation').documentationAssetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['asset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/documentation/documentation_controller').default['asset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'cart.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/cart'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['show']>>>
    }
  }
  'cart.store': {
    methods: ["POST"]
    pattern: '/api/v1/cart/items'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/shopping').cartAddValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/shopping').cartAddValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'cart.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/cart/items/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/shopping').cartUpdateValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/shopping').cartUpdateValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'cart.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/cart/items/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'cart.clear': {
    methods: ["DELETE"]
    pattern: '/api/v1/cart'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['clear']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/cart_controller').default['clear']>>>
    }
  }
  'saved_products.resolve': {
    methods: ["POST"]
    pattern: '/api/v1/wishlist/resolve'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/shopping').savedProductsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/shopping').savedProductsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['resolve']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['resolve']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'saved_products.recent': {
    methods: ["POST"]
    pattern: '/api/v1/recently-viewed/resolve'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/shopping').recentProductsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/shopping').recentProductsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['recent']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['recent']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'saved_products.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/wishlist'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['index']>>>
    }
  }
  'saved_products.store': {
    methods: ["POST"]
    pattern: '/api/v1/wishlist/items'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/shopping').wishlistAddValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/shopping').wishlistAddValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'saved_products.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/wishlist/items/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'saved_products.clear': {
    methods: ["DELETE"]
    pattern: '/api/v1/wishlist'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['clear']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['clear']>>>
    }
  }
  'saved_products.merge': {
    methods: ["POST"]
    pattern: '/api/v1/wishlist/merge'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/shopping').savedProductsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/shopping').savedProductsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['merge']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/saved_products_controller').default['merge']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.areas': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/delivery/areas'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/delivery'))['areaListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['areas']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['areas']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.options': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/delivery/options'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/delivery'))['deliveryOptionsValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['options']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['options']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'products.recommendations': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products/:slug/recommendations'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').recommendationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['recommendations']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/catalog/products_controller').default['recommendations']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'quote.store': {
    methods: ["POST"]
    pattern: '/api/v1/checkout/quote'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery').quoteValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery').quoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/shopping/quote_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/shopping/quote_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'addresses.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/addresses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['index']>>>
    }
  }
  'addresses.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/addresses/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'addresses.store': {
    methods: ["POST"]
    pattern: '/api/v1/account/addresses'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery').addressCreateValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery').addressCreateValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'addresses.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/account/addresses/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery').addressUpdateValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery').addressUpdateValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'addresses.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/account/addresses/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/addresses_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.admin_areas': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/delivery/areas'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/delivery'))['areaListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['adminAreas']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['adminAreas']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.store_area': {
    methods: ["POST"]
    pattern: '/api/v1/admin/delivery/areas'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery'))['areaCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery'))['areaCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['storeArea']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['storeArea']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.update_area': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/delivery/areas/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery'))['areaUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery'))['areaUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['updateArea']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['updateArea']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.destroy_area': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/delivery/areas/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['destroyArea']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['destroyArea']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.zones': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/delivery/zones'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['zones']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['zones']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.zone': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/delivery/zones/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['zone']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['zone']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.store_zone': {
    methods: ["POST"]
    pattern: '/api/v1/admin/delivery/zones'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery'))['zoneCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery'))['zoneCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['storeZone']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['storeZone']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.update_zone': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/delivery/zones/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery'))['zoneUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery'))['zoneUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['updateZone']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['updateZone']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.destroy_zone': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/delivery/zones/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['destroyZone']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['destroyZone']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'delivery.replace_areas': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/delivery/zones/:id/areas'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/delivery'))['zoneAreasValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/delivery'))['zoneAreasValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['replaceAreas']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/delivery/delivery_controller').default['replaceAreas']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/tax-classes'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.store': {
    methods: ["POST"]
    pattern: '/api/v1/admin/tax-classes'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/taxes'))['taxClassCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/taxes'))['taxClassCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/tax-classes/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/taxes'))['taxClassUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/taxes'))['taxClassUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/tax-classes/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.rates': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/tax-classes/:id/rates'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/taxes'))['taxRateListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['rates']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['rates']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.store_rate': {
    methods: ["POST"]
    pattern: '/api/v1/admin/tax-classes/:id/rates'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/taxes'))['taxRateCreateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/taxes'))['taxRateCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['storeRate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['storeRate']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.update_rate': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/tax-classes/:id/rates/:rateId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/taxes'))['taxRateUpdateValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; rateId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/taxes'))['taxRateUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['updateRate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['updateRate']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'taxes.destroy_rate': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/tax-classes/:id/rates/:rateId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/taxes'))['taxRateIdValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; rateId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/taxes'))['taxRateIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['destroyRate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/taxes/taxes_controller').default['destroyRate']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products/:slug/reviews'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['reviewListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.summary': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products/:slug/reviews/summary'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').slugValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['summary']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['summary']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.store': {
    methods: ["POST"]
    pattern: '/api/v1/support/tickets'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['ticketCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['ticketCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/support/tickets/:publicId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['ticketIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['show']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.messages': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/support/tickets/:publicId/messages'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['ticketMessagesValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['messages']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['messages']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.reply': {
    methods: ["POST"]
    pattern: '/api/v1/support/tickets/:publicId/messages'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['supportMessageValidator']>>
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['supportMessageValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['reply']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['reply']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.mine': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/reviews'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['mine']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['mine']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.store': {
    methods: ["POST"]
    pattern: '/api/v1/account/reviews'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['reviewCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['reviewCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/account/reviews/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['reviewUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['reviewUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.report': {
    methods: ["POST"]
    pattern: '/api/v1/reviews/:id/reports'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['reviewReportValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['reviewReportValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['report']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['report']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/support/tickets'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['ticketListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/reviews'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['moderationListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.moderate': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/reviews/:id/moderation'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['reviewModerationValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['reviewModerationValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['moderate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['moderate']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.reports': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/review-reports'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['reportListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['reports']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['reports']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'reviews.decide_report': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/review-reports/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['reportDecisionValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['reportDecisionValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['decideReport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/reviews/reviews_controller').default['decideReport']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/support/tickets'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['ticketListValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.admin_show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/support/tickets/:publicId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['ticketIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminShow']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminShow']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/support/tickets/:publicId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['ticketUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['ticketUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.admin_messages': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/support/tickets/:publicId/messages'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/engagement'))['ticketMessagesValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminMessages']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminMessages']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'support.admin_reply': {
    methods: ["POST"]
    pattern: '/api/v1/admin/support/tickets/:publicId/messages'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/engagement'))['adminSupportMessageValidator']>>
      paramsTuple: [ParamValue]
      params: { publicId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/engagement'))['adminSupportMessageValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminReply']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/support/support_controller').default['adminReply']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.staff': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/staff'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['staff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['staff']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.store_staff': {
    methods: ["POST"]
    pattern: '/api/v1/admin/staff'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/administration'))['staffCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/administration'))['staffCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['storeStaff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['storeStaff']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.update_staff': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/staff/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/administration'))['staffUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/administration'))['staffUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['updateStaff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['updateStaff']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.destroy_staff': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/staff/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['destroyStaff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['destroyStaff']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.assign_roles': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/staff/:id/roles'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/administration'))['staffRolesValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/administration'))['staffRolesValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['assignRoles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['assignRoles']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.roles': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/roles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['roles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['roles']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.store_role': {
    methods: ["POST"]
    pattern: '/api/v1/admin/roles'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/administration'))['roleCreateValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/administration'))['roleCreateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['storeRole']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['storeRole']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.update_role': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/roles/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/administration'))['roleUpdateValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/administration'))['roleUpdateValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['updateRole']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['updateRole']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.destroy_role': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/roles/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/catalog').idValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/catalog').idValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['destroyRole']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['destroyRole']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.assign_permissions': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/roles/:id/permissions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/administration'))['rolePermissionsValidator']>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/administration'))['rolePermissionsValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['assignPermissions']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['assignPermissions']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'administration.permissions': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/permissions'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['permissions']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/administration_controller').default['permissions']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.forgot': {
    methods: ["POST"]
    pattern: '/api/v1/auth/password/forgot'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['recoveryRequestValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['recoveryRequestValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['forgot']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['forgot']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.reset': {
    methods: ["POST"]
    pattern: '/api/v1/auth/password/reset'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['passwordResetValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['passwordResetValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['reset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['reset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.verify': {
    methods: ["POST"]
    pattern: '/api/v1/auth/email/verify'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['verificationTokenValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['verificationTokenValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['verify']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['verify']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.admin_forgot': {
    methods: ["POST"]
    pattern: '/api/v1/admin/auth/password/forgot'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['recoveryRequestValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['recoveryRequestValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['adminForgot']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['adminForgot']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.admin_reset': {
    methods: ["POST"]
    pattern: '/api/v1/admin/auth/password/reset'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['adminPasswordResetValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['adminPasswordResetValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['adminReset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['adminReset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.challenge': {
    methods: ["POST"]
    pattern: '/api/v1/admin/auth/mfa'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['mfaChallengeValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['mfaChallengeValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['challenge']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['challenge']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.send_verification': {
    methods: ["POST"]
    pattern: '/api/v1/account/email/verification'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['sendVerification']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['sendVerification']>>>
    }
  }
  'security.status': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/account/mfa'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['status']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['status']>>>
    }
  }
  'security.setup': {
    methods: ["POST"]
    pattern: '/api/v1/admin/account/mfa/setup'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['mfaSetupValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['mfaSetupValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['setup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['setup']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.confirm': {
    methods: ["POST"]
    pattern: '/api/v1/admin/account/mfa/confirm'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['mfaConfirmValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['mfaConfirmValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['confirm']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['confirm']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.disable': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/account/mfa'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['mfaCredentialValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['mfaCredentialValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['disable']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['disable']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'security.recovery_codes': {
    methods: ["POST"]
    pattern: '/api/v1/admin/account/mfa/recovery-codes'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/account_security'))['mfaCredentialValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/account_security'))['mfaCredentialValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['recoveryCodes']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/accounts/security_controller').default['recoveryCodes']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'hero.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/homepage/hero'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/homepage/hero_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/homepage/hero_controller').default['index']>>>
    }
  }
  'hero.image': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/homepage/hero/:slot/image'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slot: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/homepage').heroSlotValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/homepage/hero_controller').default['image']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/homepage/hero_controller').default['image']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'hero.update': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/homepage/hero/:slot'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/homepage').heroUpdateValidator)>>
      paramsTuple: [ParamValue]
      params: { slot: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/homepage').heroUpdateValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/homepage/hero_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/homepage/hero_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.arrivals': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/discovery/new-arrivals'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['arrivals']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['arrivals']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.best_sellers': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/discovery/best-sellers'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').paginationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['bestSellers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['bestSellers']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.popular': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/discovery/popular-searches'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['popular']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['popular']>>>
    }
  }
  'discovery.together': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/products/:slug/frequently-bought-together'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/catalog').slugValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['together']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['together']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.search': {
    methods: ["POST"]
    pattern: '/api/v1/discovery/search'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/discovery'))['searchValidator']>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/discovery'))['searchValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['search']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.metrics': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/discovery/search-metrics'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/discovery'))['searchMetricsValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['metrics']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['metrics']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.relationships': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/products/:id/relationships/:kind'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; kind: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/discovery'))['relationshipIdValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['relationships']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['relationships']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'discovery.replace': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/products/:id/relationships/:kind'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/discovery'))['relationshipsValidator']>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; kind: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/discovery'))['relationshipsValidator']>>
      response: ExtractResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['replace']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#modules/discovery/discovery_controller').default['replace']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
}

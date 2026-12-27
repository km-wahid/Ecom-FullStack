import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'

router
  .group(() => {
    router.get('/checkout/delivery-rates', [controllers.delivery.Delivery, 'checkoutRates'])
    router.get('/checkout/payment-methods', [controllers.orders.Orders, 'methods'])
    router
      .post('/orders', [controllers.orders.Orders, 'store'])
      .use(middleware.orderThrottle({ action: 'create' }))
    router
      .get('/orders/:publicId', [controllers.orders.Orders, 'show'])
      .use(middleware.orderThrottle({ action: 'access' }))
    router
      .post('/orders/:publicId/cancel', [controllers.orders.Orders, 'cancel'])
      .use(middleware.orderThrottle({ action: 'access' }))
    router
      .post('/account/orders/track', [controllers.orders.Orders, 'track'])
      .use(middleware.auth({ guard: 'customer' }))
      .use(middleware.orderThrottle({ action: 'access' }))
    router
      .post('/account/orders/claim', [controllers.orders.Orders, 'claim'])
      .use(middleware.auth({ guard: 'customer' }))
      .use(middleware.orderThrottle({ action: 'access' }))
    router
      .get('/account/orders', [controllers.orders.Orders, 'index'])
      .use(middleware.auth({ guard: 'customer' }))
      .use(middleware.orderThrottle({ action: 'access' }))
    router
      .group(() => {
        router.get('/orders', [controllers.orders.Orders, 'adminIndex'])
        router.get('/orders/:id', [controllers.orders.Orders, 'adminShow'])
        router.patch('/orders/:id/status', [controllers.orders.Orders, 'updateStatus'])
        router.post('/orders/:id/confirm', [controllers.orders.Orders, 'confirm'])
        router.post('/orders/:id/process', [controllers.orders.Orders, 'process'])
        router.post('/orders/:id/cancel', [controllers.orders.Orders, 'adminCancel'])
      })
      .prefix('/admin')
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
  })
  .prefix('/api/v1')
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

router.get('/', () => ({ hello: 'world' }))

router
  .group(() => {
    router.get('/auth/customer-options', [controllers.accounts.CustomerMobile, 'options'])
    router
      .post('/auth/mobile/challenges', [controllers.accounts.CustomerMobile, 'start'])
      .use(middleware.authThrottle({ action: 'security' }))
    router
      .post('/auth/mobile/reset', [controllers.accounts.CustomerMobile, 'reset'])
      .use(middleware.authThrottle({ action: 'security' }))
    router
      .group(() => {
        router.post('/account/mobile/challenges', [
          controllers.accounts.CustomerMobile,
          'startChange',
        ])
        router.post('/account/mobile/confirm', [
          controllers.accounts.CustomerMobile,
          'confirmChange',
        ])
        router.post('/account/password/change', [
          controllers.accounts.CustomerMobile,
          'changePassword',
        ])
      })
      .use(middleware.auth({ guard: 'customer' }))
      .use(middleware.authThrottle({ action: 'security' }))
    router.get('/auth/csrf-token', [controllers.accounts.Accounts, 'csrf'])
    router
      .post('/auth/signup', [controllers.accounts.Accounts, 'signup'])
      .use(middleware.authThrottle({ action: 'signup' }))
    router
      .post('/auth/login', [controllers.accounts.Accounts, 'login'])
      .use(middleware.authThrottle({ action: 'login' }))
    router.delete('/auth/session', [controllers.accounts.Accounts, 'logout'])
    router
      .get('/account/profile', [controllers.accounts.Accounts, 'profile'])
      .use(middleware.auth({ guard: 'customer' }))
    router
      .patch('/account/profile', [controllers.accounts.Accounts, 'updateProfile'])
      .use(middleware.auth({ guard: 'customer' }))
    router
      .post('/admin/auth/login', [controllers.accounts.Accounts, 'adminLogin'])
      .use(middleware.authThrottle({ action: 'login' }))
    router.delete('/admin/auth/session', [controllers.accounts.Accounts, 'adminLogout'])
    router
      .patch('/admin/account/profile', [controllers.accounts.Accounts, 'updateAdminProfile'])
      .use(middleware.auth({ guard: 'admin' }))
    router
      .get('/admin/account/profile', [controllers.accounts.Accounts, 'adminProfile'])
      .use(middleware.auth({ guard: 'admin' }))
  })
  .prefix('/api/v1')
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

router
  .group(() => {
    router.get('/categories', [controllers.catalog.Categories, 'index'])
    router.get('/categories/:slug', [controllers.catalog.Categories, 'show'])
    router.get('/brands', [controllers.catalog.Brands, 'index'])
    router.get('/products', [controllers.catalog.Products, 'index'])
    router.get('/products/:slug', [controllers.catalog.Products, 'show'])
    router.get('/products/:id/images/:imageId/content', [controllers.catalog.Images, 'content'])
    router.get('/attributes', [controllers.catalog.Attributes, 'index'])
    router.get('/collections', [controllers.catalog.Collections, 'index'])
    router.get('/collections/:slug', [controllers.catalog.Collections, 'show'])
  })
  .prefix('/api/v1')

router
  .group(() => {
    router.post('/products/:id/images', [controllers.catalog.Images, 'store'])
    router.put('/products/:id/images/order', [controllers.catalog.Images, 'order'])
    router.patch('/products/:id/images/:imageId', [controllers.catalog.Images, 'update'])
    router.delete('/products/:id/images/:imageId', [controllers.catalog.Images, 'destroy'])
    router.get('/products/:id/images/:imageId/content', [controllers.catalog.Images, 'preview'])
    router
      .get('/attributes', [controllers.catalog.Attributes, 'index'])
      .as('admin.attributes.index')
    router.post('/attributes', [controllers.catalog.Attributes, 'store'])
    router.patch('/attributes/:id', [controllers.catalog.Attributes, 'update'])
    router.delete('/attributes/:id', [controllers.catalog.Attributes, 'destroy'])
    router.post('/attributes/:id/values', [controllers.catalog.Attributes, 'storeValue'])
    router.patch('/attributes/:id/values/:valueId', [controllers.catalog.Attributes, 'updateValue'])
    router.delete('/attributes/:id/values/:valueId', [
      controllers.catalog.Attributes,
      'destroyValue',
    ])
    router.put('/attributes/:id/values/order', [controllers.catalog.Attributes, 'orderValues'])
    router.put('/products/:id/attributes', [controllers.catalog.Attributes, 'assignProduct'])
    router.put('/products/:id/variants/:variantId/attributes', [
      controllers.catalog.Attributes,
      'assignVariant',
    ])
    router.get('/collections', [controllers.catalog.Collections, 'adminIndex'])
    router.post('/collections', [controllers.catalog.Collections, 'store'])
    router.get('/collections/:id', [controllers.catalog.Collections, 'adminShow'])
    router.patch('/collections/:id', [controllers.catalog.Collections, 'update'])
    router.delete('/collections/:id', [controllers.catalog.Collections, 'destroy'])
    router.put('/collections/:id/products', [controllers.catalog.Collections, 'replace'])
    router.get('/categories', [controllers.catalog.Categories, 'adminIndex'])
    router.post('/categories', [controllers.catalog.Categories, 'store'])
    router.patch('/categories/:id', [controllers.catalog.Categories, 'update'])
    router.delete('/categories/:id', [controllers.catalog.Categories, 'destroy'])
    router.get('/brands', [controllers.catalog.Brands, 'adminIndex'])
    router.post('/brands', [controllers.catalog.Brands, 'store'])
    router.patch('/brands/:id', [controllers.catalog.Brands, 'update'])
    router.delete('/brands/:id', [controllers.catalog.Brands, 'destroy'])
    router.get('/products', [controllers.catalog.Products, 'adminIndex'])
    router.post('/products', [controllers.catalog.Products, 'store'])
    router.get('/products/:id', [controllers.catalog.Products, 'adminShow'])
    router.patch('/products/:id', [controllers.catalog.Products, 'update'])
    router.delete('/products/:id', [controllers.catalog.Products, 'destroy'])
    router.post('/products/:id/variants', [controllers.catalog.Variants, 'store'])
    router.patch('/products/:id/variants/:variantId', [controllers.catalog.Variants, 'update'])
    router.delete('/products/:id/variants/:variantId', [controllers.catalog.Variants, 'destroy'])
  })
  .prefix('/api/v1/admin')
  .use(middleware.auth({ guard: 'admin' }))
  .use(middleware.permission())
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

router
  .post('/api/v1/admin/inventory/adjustments', [controllers.inventory.Inventory, 'store'])
  .use(middleware.auth({ guard: 'admin' }))
  .use(middleware.permission({ permission: 'inventory.adjust' }))
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

router
  .group(() => {
    router.get('/docs', [controllers.documentation.Documentation, 'index'])
    router
      .get('/api/v1/docs', [controllers.documentation.Documentation, 'index'])
      .as('documentation.v1')
    router.get('/openapi.json', [controllers.documentation.Documentation, 'spec'])
    router.get('/docs/swagger-initializer.js', [
      controllers.documentation.Documentation,
      'initializer',
    ])
    router.get('/docs/assets/:file', [controllers.documentation.Documentation, 'asset'])
  })
  .use(middleware.documentation())

router
  .group(() => {
    router.get('/cart', [controllers.shopping.Cart, 'show'])
    router.post('/cart/items', [controllers.shopping.Cart, 'store'])
    router.patch('/cart/items/:id', [controllers.shopping.Cart, 'update'])
    router.delete('/cart/items/:id', [controllers.shopping.Cart, 'destroy'])
    router.delete('/cart', [controllers.shopping.Cart, 'clear'])
    router.post('/wishlist/resolve', [controllers.shopping.SavedProducts, 'resolve'])
    router.post('/recently-viewed/resolve', [controllers.shopping.SavedProducts, 'recent'])
    router
      .group(() => {
        router.get('/wishlist', [controllers.shopping.SavedProducts, 'index'])
        router.post('/wishlist/items', [controllers.shopping.SavedProducts, 'store'])
        router.delete('/wishlist/items/:id', [controllers.shopping.SavedProducts, 'destroy'])
        router.delete('/wishlist', [controllers.shopping.SavedProducts, 'clear'])
        router.post('/wishlist/merge', [controllers.shopping.SavedProducts, 'merge'])
      })
      .use(middleware.auth({ guard: 'customer' }))
  })
  .prefix('/api/v1')
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

router
  .group(() => {
    router.get('/delivery/areas', [controllers.delivery.Delivery, 'areas'])
    router.get('/delivery/options', [controllers.delivery.Delivery, 'options'])
    router.get('/products/:slug/recommendations', [controllers.catalog.Products, 'recommendations'])
    router
      .post('/checkout/quote', [controllers.shopping.Quote, 'store'])
      .use(middleware.checkoutThrottle())
    router
      .group(() => {
        router.get('/account/addresses', [controllers.delivery.Addresses, 'index'])
        router.get('/account/addresses/:id', [controllers.delivery.Addresses, 'show'])
        router.post('/account/addresses', [controllers.delivery.Addresses, 'store'])
        router.patch('/account/addresses/:id', [controllers.delivery.Addresses, 'update'])
        router.delete('/account/addresses/:id', [controllers.delivery.Addresses, 'destroy'])
      })
      .use(middleware.auth({ guard: 'customer' }))
    router
      .group(() => {
        router.get('/admin/delivery/areas', [controllers.delivery.Delivery, 'adminAreas'])
        router.post('/admin/delivery/areas', [controllers.delivery.Delivery, 'storeArea'])
        router.patch('/admin/delivery/areas/:id', [controllers.delivery.Delivery, 'updateArea'])
        router.delete('/admin/delivery/areas/:id', [controllers.delivery.Delivery, 'destroyArea'])
        router.get('/admin/delivery/zones', [controllers.delivery.Delivery, 'zones'])
        router.get('/admin/delivery/zones/:id', [controllers.delivery.Delivery, 'zone'])
        router.post('/admin/delivery/zones', [controllers.delivery.Delivery, 'storeZone'])
        router.patch('/admin/delivery/zones/:id', [controllers.delivery.Delivery, 'updateZone'])
        router.delete('/admin/delivery/zones/:id', [controllers.delivery.Delivery, 'destroyZone'])
        router.put('/admin/delivery/zones/:id/areas', [
          controllers.delivery.Delivery,
          'replaceAreas',
        ])
      })
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
    router
      .group(() => {
        router.get('/admin/tax-classes', [controllers.taxes.Taxes, 'index'])
        router.post('/admin/tax-classes', [controllers.taxes.Taxes, 'store'])
        router.patch('/admin/tax-classes/:id', [controllers.taxes.Taxes, 'update'])
        router.delete('/admin/tax-classes/:id', [controllers.taxes.Taxes, 'destroy'])
        router.get('/admin/tax-classes/:id/rates', [controllers.taxes.Taxes, 'rates'])
        router.post('/admin/tax-classes/:id/rates', [controllers.taxes.Taxes, 'storeRate'])
        router.patch('/admin/tax-classes/:id/rates/:rateId', [
          controllers.taxes.Taxes,
          'updateRate',
        ])
        router.delete('/admin/tax-classes/:id/rates/:rateId', [
          controllers.taxes.Taxes,
          'destroyRate',
        ])
      })
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
  })
  .prefix('/api/v1')
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

router
  .group(() => {
    router.get('/products/:slug/reviews', [controllers.reviews.Reviews, 'index'])
    router.get('/products/:slug/reviews/summary', [controllers.reviews.Reviews, 'summary'])
    router
      .post('/support/tickets', [controllers.support.Support, 'store'])
      .use(middleware.engagementThrottle({ action: 'ticket' }))
    router.get('/support/tickets/:publicId', [controllers.support.Support, 'show'])
    router.get('/support/tickets/:publicId/messages', [controllers.support.Support, 'messages'])
    router
      .post('/support/tickets/:publicId/messages', [controllers.support.Support, 'reply'])
      .use(middleware.engagementThrottle({ action: 'message' }))
    router
      .group(() => {
        router.get('/account/reviews', [controllers.reviews.Reviews, 'mine'])
        router
          .post('/account/reviews', [controllers.reviews.Reviews, 'store'])
          .use(middleware.engagementThrottle({ action: 'review' }))
        router
          .patch('/account/reviews/:id', [controllers.reviews.Reviews, 'update'])
          .use(middleware.engagementThrottle({ action: 'review' }))
        router
          .post('/reviews/:id/reports', [controllers.reviews.Reviews, 'report'])
          .use(middleware.engagementThrottle({ action: 'review' }))
        router.get('/account/support/tickets', [controllers.support.Support, 'index'])
      })
      .use(middleware.auth({ guard: 'customer' }))
    router
      .group(() => {
        router.get('/admin/reviews', [controllers.reviews.Reviews, 'adminIndex'])
        router.patch('/admin/reviews/:id/moderation', [controllers.reviews.Reviews, 'moderate'])
        router.get('/admin/review-reports', [controllers.reviews.Reviews, 'reports'])
        router.patch('/admin/review-reports/:id', [controllers.reviews.Reviews, 'decideReport'])
      })
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
    router
      .group(() => {
        router.get('/admin/support/tickets', [controllers.support.Support, 'adminIndex'])
        router.get('/admin/support/tickets/:publicId', [controllers.support.Support, 'adminShow'])
        router.patch('/admin/support/tickets/:publicId', [controllers.support.Support, 'update'])
        router.get('/admin/support/tickets/:publicId/messages', [
          controllers.support.Support,
          'adminMessages',
        ])
        router.post('/admin/support/tickets/:publicId/messages', [
          controllers.support.Support,
          'adminReply',
        ])
      })
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
    router
      .group(() => {
        router.get('/admin/staff', [controllers.accounts.Administration, 'staff'])
        router.post('/admin/staff', [controllers.accounts.Administration, 'storeStaff'])
        router.patch('/admin/staff/:id', [controllers.accounts.Administration, 'updateStaff'])
        router.delete('/admin/staff/:id', [controllers.accounts.Administration, 'destroyStaff'])
        router.put('/admin/staff/:id/roles', [controllers.accounts.Administration, 'assignRoles'])
        router.get('/admin/roles', [controllers.accounts.Administration, 'roles'])
        router.post('/admin/roles', [controllers.accounts.Administration, 'storeRole'])
        router.patch('/admin/roles/:id', [controllers.accounts.Administration, 'updateRole'])
        router.delete('/admin/roles/:id', [controllers.accounts.Administration, 'destroyRole'])
        router.put('/admin/roles/:id/permissions', [
          controllers.accounts.Administration,
          'assignPermissions',
        ])
        router.get('/admin/permissions', [controllers.accounts.Administration, 'permissions'])
      })
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
    router
      .group(() => {
        router.post('/auth/password/forgot', [controllers.accounts.Security, 'forgot'])
        router.post('/auth/password/reset', [controllers.accounts.Security, 'reset'])
        router.post('/auth/email/verify', [controllers.accounts.Security, 'verify'])
        router.post('/admin/auth/password/forgot', [controllers.accounts.Security, 'adminForgot'])
        router.post('/admin/auth/password/reset', [controllers.accounts.Security, 'adminReset'])
        router.post('/admin/auth/mfa', [controllers.accounts.Security, 'challenge'])
        router
          .post('/account/email/verification', [controllers.accounts.Security, 'sendVerification'])
          .use(middleware.auth({ guard: 'customer' }))
        router
          .group(() => {
            router.get('/admin/account/mfa', [controllers.accounts.Security, 'status'])
            router.post('/admin/account/mfa/setup', [controllers.accounts.Security, 'setup'])
            router.post('/admin/account/mfa/confirm', [controllers.accounts.Security, 'confirm'])
            router.delete('/admin/account/mfa', [controllers.accounts.Security, 'disable'])
            router.post('/admin/account/mfa/recovery-codes', [
              controllers.accounts.Security,
              'recoveryCodes',
            ])
          })
          .use(middleware.auth({ guard: 'admin' }))
      })
      .use(middleware.authThrottle({ action: 'security' }))
    router.get('/homepage/hero', [controllers.homepage.Hero, 'index'])
    router.get('/homepage/hero/:slot/image', [controllers.homepage.Hero, 'image'])
    router
      .put('/admin/homepage/hero/:slot', [controllers.homepage.Hero, 'update'])
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
    router.get('/discovery/new-arrivals', [controllers.discovery.Discovery, 'arrivals'])
    router.get('/discovery/best-sellers', [controllers.discovery.Discovery, 'bestSellers'])
    router.get('/discovery/popular-searches', [controllers.discovery.Discovery, 'popular'])
    router.get('/products/:slug/frequently-bought-together', [
      controllers.discovery.Discovery,
      'together',
    ])
    router
      .post('/discovery/search', [controllers.discovery.Discovery, 'search'])
      .use(middleware.engagementThrottle({ action: 'search' }))
    router
      .get('/admin/discovery/search-metrics', [controllers.discovery.Discovery, 'metrics'])
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
    router
      .group(() => {
        router.get('/admin/products/:id/relationships/:kind', [
          controllers.discovery.Discovery,
          'relationships',
        ])
        router.put('/admin/products/:id/relationships/:kind', [
          controllers.discovery.Discovery,
          'replace',
        ])
      })
      .use(middleware.auth({ guard: 'admin' }))
      .use(middleware.permission())
  })
  .prefix('/api/v1')
  .use(async ({ response }, next) => {
    response.header('Cache-Control', 'no-store')
    return next()
  })

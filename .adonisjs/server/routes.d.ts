import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'delivery.checkout_rates': { paramsTuple?: []; params?: {} }
    'orders.methods': { paramsTuple?: []; params?: {} }
    'orders.store': { paramsTuple?: []; params?: {} }
    'orders.show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'orders.cancel': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'orders.track': { paramsTuple?: []; params?: {} }
    'orders.claim': { paramsTuple?: []; params?: {} }
    'orders.index': { paramsTuple?: []; params?: {} }
    'orders.admin_index': { paramsTuple?: []; params?: {} }
    'orders.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.confirm': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.process': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.admin_cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer_mobile.options': { paramsTuple?: []; params?: {} }
    'customer_mobile.start': { paramsTuple?: []; params?: {} }
    'customer_mobile.reset': { paramsTuple?: []; params?: {} }
    'customer_mobile.start_change': { paramsTuple?: []; params?: {} }
    'customer_mobile.confirm_change': { paramsTuple?: []; params?: {} }
    'customer_mobile.change_password': { paramsTuple?: []; params?: {} }
    'accounts.csrf': { paramsTuple?: []; params?: {} }
    'accounts.signup': { paramsTuple?: []; params?: {} }
    'accounts.login': { paramsTuple?: []; params?: {} }
    'accounts.logout': { paramsTuple?: []; params?: {} }
    'accounts.profile': { paramsTuple?: []; params?: {} }
    'accounts.update_profile': { paramsTuple?: []; params?: {} }
    'accounts.admin_login': { paramsTuple?: []; params?: {} }
    'accounts.admin_logout': { paramsTuple?: []; params?: {} }
    'accounts.update_admin_profile': { paramsTuple?: []; params?: {} }
    'accounts.admin_profile': { paramsTuple?: []; params?: {} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'brands.index': { paramsTuple?: []; params?: {} }
    'products.index': { paramsTuple?: []; params?: {} }
    'products.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'images.content': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'attributes.index': { paramsTuple?: []; params?: {} }
    'collections.index': { paramsTuple?: []; params?: {} }
    'collections.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'images.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'images.order': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'images.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'images.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'images.preview': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'admin.attributes.index': { paramsTuple?: []; params?: {} }
    'attributes.store': { paramsTuple?: []; params?: {} }
    'attributes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.store_value': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.update_value': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'valueId': ParamValue} }
    'attributes.destroy_value': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'valueId': ParamValue} }
    'attributes.order_values': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.assign_product': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.assign_variant': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'variantId': ParamValue} }
    'collections.admin_index': { paramsTuple?: []; params?: {} }
    'collections.store': { paramsTuple?: []; params?: {} }
    'collections.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'collections.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'collections.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'collections.replace': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.admin_index': { paramsTuple?: []; params?: {} }
    'categories.store': { paramsTuple?: []; params?: {} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'brands.admin_index': { paramsTuple?: []; params?: {} }
    'brands.store': { paramsTuple?: []; params?: {} }
    'brands.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'brands.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.admin_index': { paramsTuple?: []; params?: {} }
    'products.store': { paramsTuple?: []; params?: {} }
    'products.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'variants.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'variants.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'variantId': ParamValue} }
    'variants.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'variantId': ParamValue} }
    'inventory.store': { paramsTuple?: []; params?: {} }
    'documentation.index': { paramsTuple?: []; params?: {} }
    'documentation.v1': { paramsTuple?: []; params?: {} }
    'documentation.spec': { paramsTuple?: []; params?: {} }
    'documentation.initializer': { paramsTuple?: []; params?: {} }
    'documentation.asset': { paramsTuple: [ParamValue]; params: {'file': ParamValue} }
    'cart.show': { paramsTuple?: []; params?: {} }
    'cart.store': { paramsTuple?: []; params?: {} }
    'cart.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'cart.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'cart.clear': { paramsTuple?: []; params?: {} }
    'saved_products.resolve': { paramsTuple?: []; params?: {} }
    'saved_products.recent': { paramsTuple?: []; params?: {} }
    'saved_products.index': { paramsTuple?: []; params?: {} }
    'saved_products.store': { paramsTuple?: []; params?: {} }
    'saved_products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'saved_products.clear': { paramsTuple?: []; params?: {} }
    'saved_products.merge': { paramsTuple?: []; params?: {} }
    'delivery.areas': { paramsTuple?: []; params?: {} }
    'delivery.options': { paramsTuple?: []; params?: {} }
    'products.recommendations': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'quote.store': { paramsTuple?: []; params?: {} }
    'addresses.index': { paramsTuple?: []; params?: {} }
    'addresses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'addresses.store': { paramsTuple?: []; params?: {} }
    'addresses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'addresses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.admin_areas': { paramsTuple?: []; params?: {} }
    'delivery.store_area': { paramsTuple?: []; params?: {} }
    'delivery.update_area': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.destroy_area': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.zones': { paramsTuple?: []; params?: {} }
    'delivery.zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.store_zone': { paramsTuple?: []; params?: {} }
    'delivery.update_zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.destroy_zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.replace_areas': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.index': { paramsTuple?: []; params?: {} }
    'taxes.store': { paramsTuple?: []; params?: {} }
    'taxes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.rates': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.store_rate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.update_rate': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'rateId': ParamValue} }
    'taxes.destroy_rate': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'rateId': ParamValue} }
    'reviews.index': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'reviews.summary': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'support.store': { paramsTuple?: []; params?: {} }
    'support.show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.messages': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.reply': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'reviews.mine': { paramsTuple?: []; params?: {} }
    'reviews.store': { paramsTuple?: []; params?: {} }
    'reviews.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.index': { paramsTuple?: []; params?: {} }
    'reviews.admin_index': { paramsTuple?: []; params?: {} }
    'reviews.moderate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.reports': { paramsTuple?: []; params?: {} }
    'reviews.decide_report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.admin_index': { paramsTuple?: []; params?: {} }
    'support.admin_show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.update': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.admin_messages': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.admin_reply': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'administration.staff': { paramsTuple?: []; params?: {} }
    'administration.store_staff': { paramsTuple?: []; params?: {} }
    'administration.update_staff': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.destroy_staff': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.assign_roles': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.roles': { paramsTuple?: []; params?: {} }
    'administration.store_role': { paramsTuple?: []; params?: {} }
    'administration.update_role': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.destroy_role': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.assign_permissions': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.permissions': { paramsTuple?: []; params?: {} }
    'security.forgot': { paramsTuple?: []; params?: {} }
    'security.reset': { paramsTuple?: []; params?: {} }
    'security.verify': { paramsTuple?: []; params?: {} }
    'security.admin_forgot': { paramsTuple?: []; params?: {} }
    'security.admin_reset': { paramsTuple?: []; params?: {} }
    'security.challenge': { paramsTuple?: []; params?: {} }
    'security.send_verification': { paramsTuple?: []; params?: {} }
    'security.status': { paramsTuple?: []; params?: {} }
    'security.setup': { paramsTuple?: []; params?: {} }
    'security.confirm': { paramsTuple?: []; params?: {} }
    'security.disable': { paramsTuple?: []; params?: {} }
    'security.recovery_codes': { paramsTuple?: []; params?: {} }
    'hero.index': { paramsTuple?: []; params?: {} }
    'hero.image': { paramsTuple: [ParamValue]; params: {'slot': ParamValue} }
    'hero.update': { paramsTuple: [ParamValue]; params: {'slot': ParamValue} }
    'discovery.arrivals': { paramsTuple?: []; params?: {} }
    'discovery.best_sellers': { paramsTuple?: []; params?: {} }
    'discovery.popular': { paramsTuple?: []; params?: {} }
    'discovery.together': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'discovery.search': { paramsTuple?: []; params?: {} }
    'discovery.metrics': { paramsTuple?: []; params?: {} }
    'discovery.relationships': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
    'discovery.replace': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
  }
  GET: {
    'delivery.checkout_rates': { paramsTuple?: []; params?: {} }
    'orders.methods': { paramsTuple?: []; params?: {} }
    'orders.show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'orders.index': { paramsTuple?: []; params?: {} }
    'orders.admin_index': { paramsTuple?: []; params?: {} }
    'orders.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer_mobile.options': { paramsTuple?: []; params?: {} }
    'accounts.csrf': { paramsTuple?: []; params?: {} }
    'accounts.profile': { paramsTuple?: []; params?: {} }
    'accounts.admin_profile': { paramsTuple?: []; params?: {} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'brands.index': { paramsTuple?: []; params?: {} }
    'products.index': { paramsTuple?: []; params?: {} }
    'products.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'images.content': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'attributes.index': { paramsTuple?: []; params?: {} }
    'collections.index': { paramsTuple?: []; params?: {} }
    'collections.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'images.preview': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'admin.attributes.index': { paramsTuple?: []; params?: {} }
    'collections.admin_index': { paramsTuple?: []; params?: {} }
    'collections.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.admin_index': { paramsTuple?: []; params?: {} }
    'brands.admin_index': { paramsTuple?: []; params?: {} }
    'products.admin_index': { paramsTuple?: []; params?: {} }
    'products.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documentation.index': { paramsTuple?: []; params?: {} }
    'documentation.v1': { paramsTuple?: []; params?: {} }
    'documentation.spec': { paramsTuple?: []; params?: {} }
    'documentation.initializer': { paramsTuple?: []; params?: {} }
    'documentation.asset': { paramsTuple: [ParamValue]; params: {'file': ParamValue} }
    'cart.show': { paramsTuple?: []; params?: {} }
    'saved_products.index': { paramsTuple?: []; params?: {} }
    'delivery.areas': { paramsTuple?: []; params?: {} }
    'delivery.options': { paramsTuple?: []; params?: {} }
    'products.recommendations': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'addresses.index': { paramsTuple?: []; params?: {} }
    'addresses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.admin_areas': { paramsTuple?: []; params?: {} }
    'delivery.zones': { paramsTuple?: []; params?: {} }
    'delivery.zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.index': { paramsTuple?: []; params?: {} }
    'taxes.rates': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.index': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'reviews.summary': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'support.show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.messages': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'reviews.mine': { paramsTuple?: []; params?: {} }
    'support.index': { paramsTuple?: []; params?: {} }
    'reviews.admin_index': { paramsTuple?: []; params?: {} }
    'reviews.reports': { paramsTuple?: []; params?: {} }
    'support.admin_index': { paramsTuple?: []; params?: {} }
    'support.admin_show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.admin_messages': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'administration.staff': { paramsTuple?: []; params?: {} }
    'administration.roles': { paramsTuple?: []; params?: {} }
    'administration.permissions': { paramsTuple?: []; params?: {} }
    'security.status': { paramsTuple?: []; params?: {} }
    'hero.index': { paramsTuple?: []; params?: {} }
    'hero.image': { paramsTuple: [ParamValue]; params: {'slot': ParamValue} }
    'discovery.arrivals': { paramsTuple?: []; params?: {} }
    'discovery.best_sellers': { paramsTuple?: []; params?: {} }
    'discovery.popular': { paramsTuple?: []; params?: {} }
    'discovery.together': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'discovery.metrics': { paramsTuple?: []; params?: {} }
    'discovery.relationships': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
  }
  HEAD: {
    'delivery.checkout_rates': { paramsTuple?: []; params?: {} }
    'orders.methods': { paramsTuple?: []; params?: {} }
    'orders.show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'orders.index': { paramsTuple?: []; params?: {} }
    'orders.admin_index': { paramsTuple?: []; params?: {} }
    'orders.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer_mobile.options': { paramsTuple?: []; params?: {} }
    'accounts.csrf': { paramsTuple?: []; params?: {} }
    'accounts.profile': { paramsTuple?: []; params?: {} }
    'accounts.admin_profile': { paramsTuple?: []; params?: {} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'brands.index': { paramsTuple?: []; params?: {} }
    'products.index': { paramsTuple?: []; params?: {} }
    'products.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'images.content': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'attributes.index': { paramsTuple?: []; params?: {} }
    'collections.index': { paramsTuple?: []; params?: {} }
    'collections.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'images.preview': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'admin.attributes.index': { paramsTuple?: []; params?: {} }
    'collections.admin_index': { paramsTuple?: []; params?: {} }
    'collections.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.admin_index': { paramsTuple?: []; params?: {} }
    'brands.admin_index': { paramsTuple?: []; params?: {} }
    'products.admin_index': { paramsTuple?: []; params?: {} }
    'products.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documentation.index': { paramsTuple?: []; params?: {} }
    'documentation.v1': { paramsTuple?: []; params?: {} }
    'documentation.spec': { paramsTuple?: []; params?: {} }
    'documentation.initializer': { paramsTuple?: []; params?: {} }
    'documentation.asset': { paramsTuple: [ParamValue]; params: {'file': ParamValue} }
    'cart.show': { paramsTuple?: []; params?: {} }
    'saved_products.index': { paramsTuple?: []; params?: {} }
    'delivery.areas': { paramsTuple?: []; params?: {} }
    'delivery.options': { paramsTuple?: []; params?: {} }
    'products.recommendations': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'addresses.index': { paramsTuple?: []; params?: {} }
    'addresses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.admin_areas': { paramsTuple?: []; params?: {} }
    'delivery.zones': { paramsTuple?: []; params?: {} }
    'delivery.zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.index': { paramsTuple?: []; params?: {} }
    'taxes.rates': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.index': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'reviews.summary': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'support.show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.messages': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'reviews.mine': { paramsTuple?: []; params?: {} }
    'support.index': { paramsTuple?: []; params?: {} }
    'reviews.admin_index': { paramsTuple?: []; params?: {} }
    'reviews.reports': { paramsTuple?: []; params?: {} }
    'support.admin_index': { paramsTuple?: []; params?: {} }
    'support.admin_show': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'support.admin_messages': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'administration.staff': { paramsTuple?: []; params?: {} }
    'administration.roles': { paramsTuple?: []; params?: {} }
    'administration.permissions': { paramsTuple?: []; params?: {} }
    'security.status': { paramsTuple?: []; params?: {} }
    'hero.index': { paramsTuple?: []; params?: {} }
    'hero.image': { paramsTuple: [ParamValue]; params: {'slot': ParamValue} }
    'discovery.arrivals': { paramsTuple?: []; params?: {} }
    'discovery.best_sellers': { paramsTuple?: []; params?: {} }
    'discovery.popular': { paramsTuple?: []; params?: {} }
    'discovery.together': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'discovery.metrics': { paramsTuple?: []; params?: {} }
    'discovery.relationships': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
  }
  POST: {
    'orders.store': { paramsTuple?: []; params?: {} }
    'orders.cancel': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'orders.track': { paramsTuple?: []; params?: {} }
    'orders.claim': { paramsTuple?: []; params?: {} }
    'orders.confirm': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.process': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'orders.admin_cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'customer_mobile.start': { paramsTuple?: []; params?: {} }
    'customer_mobile.reset': { paramsTuple?: []; params?: {} }
    'customer_mobile.start_change': { paramsTuple?: []; params?: {} }
    'customer_mobile.confirm_change': { paramsTuple?: []; params?: {} }
    'customer_mobile.change_password': { paramsTuple?: []; params?: {} }
    'accounts.signup': { paramsTuple?: []; params?: {} }
    'accounts.login': { paramsTuple?: []; params?: {} }
    'accounts.admin_login': { paramsTuple?: []; params?: {} }
    'images.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.store': { paramsTuple?: []; params?: {} }
    'attributes.store_value': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'collections.store': { paramsTuple?: []; params?: {} }
    'categories.store': { paramsTuple?: []; params?: {} }
    'brands.store': { paramsTuple?: []; params?: {} }
    'products.store': { paramsTuple?: []; params?: {} }
    'variants.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'inventory.store': { paramsTuple?: []; params?: {} }
    'cart.store': { paramsTuple?: []; params?: {} }
    'saved_products.resolve': { paramsTuple?: []; params?: {} }
    'saved_products.recent': { paramsTuple?: []; params?: {} }
    'saved_products.store': { paramsTuple?: []; params?: {} }
    'saved_products.merge': { paramsTuple?: []; params?: {} }
    'quote.store': { paramsTuple?: []; params?: {} }
    'addresses.store': { paramsTuple?: []; params?: {} }
    'delivery.store_area': { paramsTuple?: []; params?: {} }
    'delivery.store_zone': { paramsTuple?: []; params?: {} }
    'taxes.store': { paramsTuple?: []; params?: {} }
    'taxes.store_rate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.store': { paramsTuple?: []; params?: {} }
    'support.reply': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'reviews.store': { paramsTuple?: []; params?: {} }
    'reviews.report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.admin_reply': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'administration.store_staff': { paramsTuple?: []; params?: {} }
    'administration.store_role': { paramsTuple?: []; params?: {} }
    'security.forgot': { paramsTuple?: []; params?: {} }
    'security.reset': { paramsTuple?: []; params?: {} }
    'security.verify': { paramsTuple?: []; params?: {} }
    'security.admin_forgot': { paramsTuple?: []; params?: {} }
    'security.admin_reset': { paramsTuple?: []; params?: {} }
    'security.challenge': { paramsTuple?: []; params?: {} }
    'security.send_verification': { paramsTuple?: []; params?: {} }
    'security.setup': { paramsTuple?: []; params?: {} }
    'security.confirm': { paramsTuple?: []; params?: {} }
    'security.recovery_codes': { paramsTuple?: []; params?: {} }
    'discovery.search': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'orders.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'accounts.update_profile': { paramsTuple?: []; params?: {} }
    'accounts.update_admin_profile': { paramsTuple?: []; params?: {} }
    'images.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'attributes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.update_value': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'valueId': ParamValue} }
    'collections.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'brands.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'variants.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'variantId': ParamValue} }
    'cart.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'addresses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.update_area': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.update_zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.update_rate': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'rateId': ParamValue} }
    'reviews.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.moderate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'reviews.decide_report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'support.update': { paramsTuple: [ParamValue]; params: {'publicId': ParamValue} }
    'administration.update_staff': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.update_role': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'accounts.logout': { paramsTuple?: []; params?: {} }
    'accounts.admin_logout': { paramsTuple?: []; params?: {} }
    'images.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'imageId': ParamValue} }
    'attributes.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.destroy_value': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'valueId': ParamValue} }
    'collections.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'brands.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'variants.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'variantId': ParamValue} }
    'cart.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'cart.clear': { paramsTuple?: []; params?: {} }
    'saved_products.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'saved_products.clear': { paramsTuple?: []; params?: {} }
    'addresses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.destroy_area': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.destroy_zone': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'taxes.destroy_rate': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'rateId': ParamValue} }
    'administration.destroy_staff': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.destroy_role': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'security.disable': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'images.order': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.order_values': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.assign_product': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attributes.assign_variant': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'variantId': ParamValue} }
    'collections.replace': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'delivery.replace_areas': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.assign_roles': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'administration.assign_permissions': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'hero.update': { paramsTuple: [ParamValue]; params: {'slot': ParamValue} }
    'discovery.replace': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}
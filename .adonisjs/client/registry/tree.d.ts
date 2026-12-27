/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  delivery: {
    checkoutRates: typeof routes['delivery.checkout_rates']
    areas: typeof routes['delivery.areas']
    options: typeof routes['delivery.options']
    adminAreas: typeof routes['delivery.admin_areas']
    storeArea: typeof routes['delivery.store_area']
    updateArea: typeof routes['delivery.update_area']
    destroyArea: typeof routes['delivery.destroy_area']
    zones: typeof routes['delivery.zones']
    zone: typeof routes['delivery.zone']
    storeZone: typeof routes['delivery.store_zone']
    updateZone: typeof routes['delivery.update_zone']
    destroyZone: typeof routes['delivery.destroy_zone']
    replaceAreas: typeof routes['delivery.replace_areas']
  }
  orders: {
    methods: typeof routes['orders.methods']
    store: typeof routes['orders.store']
    show: typeof routes['orders.show']
    cancel: typeof routes['orders.cancel']
    track: typeof routes['orders.track']
    claim: typeof routes['orders.claim']
    index: typeof routes['orders.index']
    adminIndex: typeof routes['orders.admin_index']
    adminShow: typeof routes['orders.admin_show']
    updateStatus: typeof routes['orders.update_status']
    confirm: typeof routes['orders.confirm']
    process: typeof routes['orders.process']
    adminCancel: typeof routes['orders.admin_cancel']
  }
  customerMobile: {
    options: typeof routes['customer_mobile.options']
    start: typeof routes['customer_mobile.start']
    reset: typeof routes['customer_mobile.reset']
    startChange: typeof routes['customer_mobile.start_change']
    confirmChange: typeof routes['customer_mobile.confirm_change']
    changePassword: typeof routes['customer_mobile.change_password']
  }
  accounts: {
    csrf: typeof routes['accounts.csrf']
    signup: typeof routes['accounts.signup']
    login: typeof routes['accounts.login']
    logout: typeof routes['accounts.logout']
    profile: typeof routes['accounts.profile']
    updateProfile: typeof routes['accounts.update_profile']
    adminLogin: typeof routes['accounts.admin_login']
    adminLogout: typeof routes['accounts.admin_logout']
    updateAdminProfile: typeof routes['accounts.update_admin_profile']
    adminProfile: typeof routes['accounts.admin_profile']
  }
  categories: {
    index: typeof routes['categories.index']
    show: typeof routes['categories.show']
    adminIndex: typeof routes['categories.admin_index']
    store: typeof routes['categories.store']
    update: typeof routes['categories.update']
    destroy: typeof routes['categories.destroy']
  }
  brands: {
    index: typeof routes['brands.index']
    adminIndex: typeof routes['brands.admin_index']
    store: typeof routes['brands.store']
    update: typeof routes['brands.update']
    destroy: typeof routes['brands.destroy']
  }
  products: {
    index: typeof routes['products.index']
    show: typeof routes['products.show']
    adminIndex: typeof routes['products.admin_index']
    store: typeof routes['products.store']
    adminShow: typeof routes['products.admin_show']
    update: typeof routes['products.update']
    destroy: typeof routes['products.destroy']
    recommendations: typeof routes['products.recommendations']
  }
  images: {
    content: typeof routes['images.content']
    store: typeof routes['images.store']
    order: typeof routes['images.order']
    update: typeof routes['images.update']
    destroy: typeof routes['images.destroy']
    preview: typeof routes['images.preview']
  }
  attributes: {
    index: typeof routes['attributes.index']
    store: typeof routes['attributes.store']
    update: typeof routes['attributes.update']
    destroy: typeof routes['attributes.destroy']
    storeValue: typeof routes['attributes.store_value']
    updateValue: typeof routes['attributes.update_value']
    destroyValue: typeof routes['attributes.destroy_value']
    orderValues: typeof routes['attributes.order_values']
    assignProduct: typeof routes['attributes.assign_product']
    assignVariant: typeof routes['attributes.assign_variant']
  }
  collections: {
    index: typeof routes['collections.index']
    show: typeof routes['collections.show']
    adminIndex: typeof routes['collections.admin_index']
    store: typeof routes['collections.store']
    adminShow: typeof routes['collections.admin_show']
    update: typeof routes['collections.update']
    destroy: typeof routes['collections.destroy']
    replace: typeof routes['collections.replace']
  }
  admin: {
    attributes: {
      index: typeof routes['admin.attributes.index']
    }
  }
  variants: {
    store: typeof routes['variants.store']
    update: typeof routes['variants.update']
    destroy: typeof routes['variants.destroy']
  }
  inventory: {
    store: typeof routes['inventory.store']
  }
  documentation: {
    index: typeof routes['documentation.index']
    v1: typeof routes['documentation.v1']
    spec: typeof routes['documentation.spec']
    initializer: typeof routes['documentation.initializer']
    asset: typeof routes['documentation.asset']
  }
  cart: {
    show: typeof routes['cart.show']
    store: typeof routes['cart.store']
    update: typeof routes['cart.update']
    destroy: typeof routes['cart.destroy']
    clear: typeof routes['cart.clear']
  }
  savedProducts: {
    resolve: typeof routes['saved_products.resolve']
    recent: typeof routes['saved_products.recent']
    index: typeof routes['saved_products.index']
    store: typeof routes['saved_products.store']
    destroy: typeof routes['saved_products.destroy']
    clear: typeof routes['saved_products.clear']
    merge: typeof routes['saved_products.merge']
  }
  quote: {
    store: typeof routes['quote.store']
  }
  addresses: {
    index: typeof routes['addresses.index']
    show: typeof routes['addresses.show']
    store: typeof routes['addresses.store']
    update: typeof routes['addresses.update']
    destroy: typeof routes['addresses.destroy']
  }
  taxes: {
    index: typeof routes['taxes.index']
    store: typeof routes['taxes.store']
    update: typeof routes['taxes.update']
    destroy: typeof routes['taxes.destroy']
    rates: typeof routes['taxes.rates']
    storeRate: typeof routes['taxes.store_rate']
    updateRate: typeof routes['taxes.update_rate']
    destroyRate: typeof routes['taxes.destroy_rate']
  }
  reviews: {
    index: typeof routes['reviews.index']
    summary: typeof routes['reviews.summary']
    mine: typeof routes['reviews.mine']
    store: typeof routes['reviews.store']
    update: typeof routes['reviews.update']
    report: typeof routes['reviews.report']
    adminIndex: typeof routes['reviews.admin_index']
    moderate: typeof routes['reviews.moderate']
    reports: typeof routes['reviews.reports']
    decideReport: typeof routes['reviews.decide_report']
  }
  support: {
    store: typeof routes['support.store']
    show: typeof routes['support.show']
    messages: typeof routes['support.messages']
    reply: typeof routes['support.reply']
    index: typeof routes['support.index']
    adminIndex: typeof routes['support.admin_index']
    adminShow: typeof routes['support.admin_show']
    update: typeof routes['support.update']
    adminMessages: typeof routes['support.admin_messages']
    adminReply: typeof routes['support.admin_reply']
  }
  administration: {
    staff: typeof routes['administration.staff']
    storeStaff: typeof routes['administration.store_staff']
    updateStaff: typeof routes['administration.update_staff']
    destroyStaff: typeof routes['administration.destroy_staff']
    assignRoles: typeof routes['administration.assign_roles']
    roles: typeof routes['administration.roles']
    storeRole: typeof routes['administration.store_role']
    updateRole: typeof routes['administration.update_role']
    destroyRole: typeof routes['administration.destroy_role']
    assignPermissions: typeof routes['administration.assign_permissions']
    permissions: typeof routes['administration.permissions']
  }
  security: {
    forgot: typeof routes['security.forgot']
    reset: typeof routes['security.reset']
    verify: typeof routes['security.verify']
    adminForgot: typeof routes['security.admin_forgot']
    adminReset: typeof routes['security.admin_reset']
    challenge: typeof routes['security.challenge']
    sendVerification: typeof routes['security.send_verification']
    status: typeof routes['security.status']
    setup: typeof routes['security.setup']
    confirm: typeof routes['security.confirm']
    disable: typeof routes['security.disable']
    recoveryCodes: typeof routes['security.recovery_codes']
  }
  hero: {
    index: typeof routes['hero.index']
    image: typeof routes['hero.image']
    update: typeof routes['hero.update']
  }
  discovery: {
    arrivals: typeof routes['discovery.arrivals']
    bestSellers: typeof routes['discovery.best_sellers']
    popular: typeof routes['discovery.popular']
    together: typeof routes['discovery.together']
    search: typeof routes['discovery.search']
    metrics: typeof routes['discovery.metrics']
    relationships: typeof routes['discovery.relationships']
    replace: typeof routes['discovery.replace']
  }
}

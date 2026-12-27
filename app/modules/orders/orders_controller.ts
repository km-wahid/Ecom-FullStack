import type { HttpContext } from '@adonisjs/core/http'
import env from '#start/env'
import AppException from '#exceptions/app_exception'
import * as validators from '#validators/orders'
import { requireActive } from '../accounts/accounts_service.js'
import { guestCartToken } from '../shopping/cart_identity.js'
import CheckoutService from './checkout_service.js'
import OrdersService, { type OrderReader } from './orders_service.js'
import { identityHash } from './commerce_rules.js'
import OrderTransformer from './order_transformer.js'
import OrderDetailTransformer from './order_detail_transformer.js'
import AdminOrderTransformer from './admin_order_transformer.js'
import AdminOrderSummaryTransformer from './admin_order_summary_transformer.js'
export default class OrdersController {
  private orders = new OrdersService()
  private async customer(ctx: HttpContext) {
    const guard = ctx.auth.use('customer')
    if (!(await guard.check())) return undefined
    const user = guard.getUserOrFail()
    requireActive(user)
    return user.id
  }
  private async reader(ctx: HttpContext): Promise<OrderReader> {
    const { headers } = await ctx.request.validateUsing(validators.orderHeadersValidator)
    const token = headers['x-order-token']
    if (token) return { accessCredential: token }
    const userId = await this.customer(ctx)
    if (userId) return { userId }
    throw new AppException('UNAUTHENTICATED', 'Sign in or supply the private order credential', 401)
  }
  async methods() {
    const rows = await this.orders.paymentMethods()
    return {
      data: {
        methods: rows.map((row) => ({ id: row.id, code: row.code, name: row.name, kind: 'cod' })),
      },
    }
  }
  async store(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(validators.placeOrderValidator)
    const userId = await this.customer(ctx)
    // The CSRF session also gives first-time guests a stable identity on a lost response.
    const identity = userId
      ? { userId }
      : {
          guestToken:
            guestCartToken(ctx.request) ??
            identityHash(`guest-checkout:${ctx.session.sessionId}`, env.get('APP_KEY').release()),
        }
    const result = await new CheckoutService().create(input, identity, true)
    const order = await this.orders.read(
      result.order.public_id,
      userId ? { userId } : { accessCredential: result.accessCredential }
    )
    return ctx.response.created(
      await ctx.serialize({
        order: OrderDetailTransformer.transform(order),
        accessCredential: userId ? null : result.accessCredential,
      })
    )
  }
  async show(ctx: HttpContext) {
    const { params } = await ctx.request.validateUsing(validators.orderAccessValidator)
    return ctx.serialize({
      order: OrderDetailTransformer.transform(
        await this.orders.read(params.publicId, await this.reader(ctx))
      ),
    })
  }
  async track(ctx: HttpContext) {
    const userId = await this.customer(ctx)
    if (!userId) throw new AppException('UNAUTHENTICATED', 'Sign in to track your order', 401)
    const { orderId, phone } = await ctx.request.validateUsing(validators.trackOrderValidator)
    const order = await this.orders.read(orderId, { userId, phone })
    return ctx.serialize({ order: OrderDetailTransformer.transform(order) })
  }
  async claim(ctx: HttpContext) {
    const { orderId, accessCredential } = await ctx.request.validateUsing(
      validators.claimOrderValidator
    )
    const userId = ctx.auth.use('customer').getUserOrFail().id
    const order = await this.orders.claim(orderId, userId, accessCredential)
    return ctx.serialize({ order: OrderDetailTransformer.transform(order) })
  }
  async index(ctx: HttpContext) {
    const userId = await this.customer(ctx)
    if (!userId) throw new AppException('UNAUTHENTICATED', 'Sign in to search your orders', 401)
    const rows = await this.orders.list(
      await ctx.request.validateUsing(validators.orderListValidator),
      userId
    )
    return ctx.serialize(OrderTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async cancel(ctx: HttpContext) {
    const { params, reason } = await ctx.request.validateUsing(validators.cancelOrderValidator)
    return ctx.serialize({
      order: OrderDetailTransformer.transform(
        await this.orders.cancel(params.publicId, await this.reader(ctx), reason)
      ),
    })
  }
  async adminIndex(ctx: HttpContext) {
    const rows = await this.orders.list(
      await ctx.request.validateUsing(validators.adminOrderListValidator)
    )
    return ctx.serialize(AdminOrderSummaryTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async adminShow(ctx: HttpContext) {
    const { params } = await ctx.request.validateUsing(validators.adminOrderIdValidator)
    return ctx.serialize({
      order: AdminOrderTransformer.transform(await this.orders.adminRead(params.id)),
    })
  }
  async confirm(ctx: HttpContext) {
    const { params } = await ctx.request.validateUsing(validators.adminOrderIdValidator)
    return ctx.serialize({
      order: AdminOrderTransformer.transform(
        await this.orders.confirm(params.id, ctx.auth.use('admin').getUserOrFail().id)
      ),
    })
  }
  async process(ctx: HttpContext) {
    const { params, note } = await ctx.request.validateUsing(validators.adminOrderActionValidator)
    return ctx.serialize({
      order: AdminOrderTransformer.transform(
        await this.orders.process(params.id, ctx.auth.use('admin').getUserOrFail().id, note)
      ),
    })
  }
  async updateStatus(ctx: HttpContext) {
    const { params, status, note } = await ctx.request.validateUsing(
      validators.adminOrderStatusValidator
    )
    return ctx.serialize({
      order: AdminOrderTransformer.transform(
        await this.orders.updateStatus(
          params.id,
          ctx.auth.use('admin').getUserOrFail().id,
          status,
          note
        )
      ),
    })
  }
  async adminCancel(ctx: HttpContext) {
    const { params, note } = await ctx.request.validateUsing(validators.adminOrderActionValidator)
    return ctx.serialize({
      order: AdminOrderTransformer.transform(
        await this.orders.cancelByAdmin(params.id, ctx.auth.use('admin').getUserOrFail().id, note)
      ),
    })
  }
}

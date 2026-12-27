import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/engagement'
import SupportService from './support_service.js'
import TicketTransformer from './ticket_transformer.js'
import AdminTicketTransformer from './admin_ticket_transformer.js'
import MessageTransformer from './message_transformer.js'
import AdminMessageTransformer from './admin_message_transformer.js'
import { requireActive } from '../accounts/accounts_service.js'
export default class SupportController {
  private support = new SupportService()
  private async identity(ctx: HttpContext) {
    const guard = ctx.auth.use('customer')
    let userId: number | undefined
    if (await guard.check()) {
      const user = guard.getUserOrFail()
      requireActive(user)
      userId = user.id
    }
    const { headers } = await ctx.request.validateUsing(validators.guestTicketHeadersValidator)
    return { userId, credential: headers['x-ticket-token'] }
  }
  async store(ctx: HttpContext) {
    const input = await ctx.request.validateUsing(validators.ticketCreateValidator)
    const { userId } = await this.identity(ctx)
    const result = await this.support.create(userId, input)
    return ctx.response.created(
      await ctx.serialize({
        ticket: TicketTransformer.transform(result.ticket),
        accessCredential: result.accessCredential,
      })
    )
  }
  async index({ request, auth, serialize }: HttpContext) {
    const rows = await this.support.list(
      await request.validateUsing(validators.ticketListValidator),
      auth.use('customer').getUserOrFail().id
    )
    return serialize(TicketTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async show(ctx: HttpContext) {
    const { params } = await ctx.request.validateUsing(validators.ticketIdValidator)
    return ctx.serialize({
      ticket: TicketTransformer.transform(
        await this.support.ticket(params.publicId, await this.identity(ctx))
      ),
    })
  }
  async messages(ctx: HttpContext) {
    const { params, page, perPage } = await ctx.request.validateUsing(
      validators.ticketMessagesValidator
    )
    const rows = await this.support.messages(
      params.publicId,
      await this.identity(ctx),
      page,
      perPage
    )
    return ctx.serialize(MessageTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async reply(ctx: HttpContext) {
    const { params, body } = await ctx.request.validateUsing(validators.supportMessageValidator)
    return ctx.response.created(
      await ctx.serialize({
        message: MessageTransformer.transform(
          await this.support.reply(params.publicId, await this.identity(ctx), body)
        ),
      })
    )
  }
  async adminIndex({ request, serialize }: HttpContext) {
    const rows = await this.support.list(
      await request.validateUsing(validators.ticketListValidator)
    )
    return serialize(AdminTicketTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async adminShow({ request, serialize }: HttpContext) {
    const { params } = await request.validateUsing(validators.ticketIdValidator)
    return serialize({
      ticket: AdminTicketTransformer.transform(
        await this.support.ticket(params.publicId, {}, true)
      ),
    })
  }
  async adminMessages({ request, serialize }: HttpContext) {
    const { params, page, perPage } = await request.validateUsing(
      validators.ticketMessagesValidator
    )
    const rows = await this.support.messages(params.publicId, {}, page, perPage, true)
    return serialize(AdminMessageTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async adminReply({ request, auth, response, serialize }: HttpContext) {
    const { params, body, isInternal } = await request.validateUsing(
      validators.adminSupportMessageValidator
    )
    return response.created(
      await serialize({
        message: AdminMessageTransformer.transform(
          await this.support.adminReply(
            auth.use('admin').getUserOrFail().id,
            params.publicId,
            body,
            isInternal
          )
        ),
      })
    )
  }
  async update({ request, auth, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.ticketUpdateValidator)
    return serialize({
      ticket: AdminTicketTransformer.transform(
        await this.support.update(auth.use('admin').getUserOrFail().id, params.publicId, input)
      ),
    })
  }
}

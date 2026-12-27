import type { HttpContext } from '@adonisjs/core/http'
import * as validators from '#validators/engagement'
import { paginationValidator, slugValidator } from '#validators/catalog'
import ReviewsService from './reviews_service.js'
import ReviewTransformer from './review_transformer.js'
import OwnReviewTransformer from './own_review_transformer.js'
import AdminReviewTransformer from './admin_review_transformer.js'
import ReportTransformer from './report_transformer.js'
import ReportReceiptTransformer from './report_receipt_transformer.js'
export default class ReviewsController {
  private reviews = new ReviewsService()
  async index({ request, serialize }: HttpContext) {
    const { params, ...filters } = await request.validateUsing(validators.reviewListValidator)
    const rows = await this.reviews.publicList(params.slug, filters)
    return serialize(ReviewTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async summary({ request }: HttpContext) {
    const { params } = await request.validateUsing(slugValidator)
    return { data: { summary: await this.reviews.summary(params.slug) } }
  }
  async mine({ request, auth, serialize }: HttpContext) {
    const { page, perPage } = await request.validateUsing(paginationValidator)
    const rows = await this.reviews.mine(auth.use('customer').getUserOrFail().id, page, perPage)
    return serialize(OwnReviewTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async store({ request, auth, response, serialize }: HttpContext) {
    const input = await request.validateUsing(validators.reviewCreateValidator)
    return response.created(
      await serialize({
        review: OwnReviewTransformer.transform(
          await this.reviews.create(auth.use('customer').getUserOrFail().id, input)
        ),
      })
    )
  }
  async update({ request, auth, serialize }: HttpContext) {
    const { params, ...input } = await request.validateUsing(validators.reviewUpdateValidator)
    return serialize({
      review: OwnReviewTransformer.transform(
        await this.reviews.update(auth.use('customer').getUserOrFail().id, params.id, input)
      ),
    })
  }
  async adminIndex({ request, serialize }: HttpContext) {
    const rows = await this.reviews.adminList(
      await request.validateUsing(validators.moderationListValidator)
    )
    return serialize(AdminReviewTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async moderate({ request, auth, serialize }: HttpContext) {
    const { params, status, note } = await request.validateUsing(
      validators.reviewModerationValidator
    )
    return serialize({
      review: AdminReviewTransformer.transform(
        await this.reviews.moderate(auth.use('admin').getUserOrFail().id, params.id, status, note)
      ),
    })
  }
  async report({ request, auth, response, serialize }: HttpContext) {
    const { params, reason } = await request.validateUsing(validators.reviewReportValidator)
    const report = await this.reviews.report(
      auth.use('customer').getUserOrFail().id,
      params.id,
      reason
    )
    return response.created(await serialize({ report: ReportReceiptTransformer.transform(report) }))
  }
  async reports({ request, serialize }: HttpContext) {
    const rows = await this.reviews.reports(
      await request.validateUsing(validators.reportListValidator)
    )
    return serialize(ReportTransformer.paginate(rows.all(), rows.getMeta()))
  }
  async decideReport({ request, auth, serialize }: HttpContext) {
    const { params, status, note } = await request.validateUsing(validators.reportDecisionValidator)
    return serialize({
      report: ReportTransformer.transform(
        await this.reviews.decideReport(
          auth.use('admin').getUserOrFail().id,
          params.id,
          status,
          note
        )
      ),
    })
  }
}

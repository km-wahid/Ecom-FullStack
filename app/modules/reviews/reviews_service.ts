import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Review from '#models/review'
import ReviewReport from '#models/review_report'
import OrderItem from '#models/order_item'
import AuditLog from '#models/audit_log'
import AppException from '#exceptions/app_exception'
import ProductsService from '../catalog/products_service.js'
import { requireAdmin } from '../orders/commerce_database.js'
export default class ReviewsService {
  async publicList(
    slug: string,
    filters: { page?: number; perPage?: number; rating?: number; sort?: string }
  ) {
    const product = await new ProductsService().publicQuery().where('slug', slug).first()
    if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    const query = Review.query().where('product_id', product.id).where('status', 'approved')
    if (filters.rating) query.where('rating', filters.rating)
    if (filters.sort === 'highest' || filters.sort === 'lowest')
      query.orderBy('rating', filters.sort === 'highest' ? 'desc' : 'asc')
    return query
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  async summary(slug: string) {
    const product = await new ProductsService().publicQuery().where('slug', slug).first()
    if (!product) throw new AppException('PRODUCT_NOT_FOUND', 'Product not found', 404)
    const counts = await Review.query()
      .where('product_id', product.id)
      .where('status', 'approved')
      .select('rating')
      .count('* as total')
      .groupBy('rating')
    const histogram = [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: Number(counts.find((row) => row.rating === rating)?.$extras.total ?? 0),
    }))
    const total = histogram.reduce((sum, row) => sum + row.count, 0)
    const sum = histogram.reduce((value, row) => value + row.rating * row.count, 0)
    return {
      count: total,
      averageRating: total === 0 ? null : Math.round((sum / total) * 100) / 100,
      histogram,
    }
  }
  mine(userId: number, page = 1, perPage = 20) {
    return Review.query().where('user_id', userId).orderBy('id', 'desc').paginate(page, perPage)
  }
  async create(userId: number, input: { orderItemId: number; rating: number; body: string }) {
    return db.transaction(async (trx) => {
      const item = await OrderItem.query({ client: trx })
        .where('id', input.orderItemId)
        .preload('order')
        .forUpdate()
        .first()
      if (!item || item.order.userId !== userId)
        throw new AppException('ORDER_ITEM_NOT_FOUND', 'Order item not found', 404)
      if (item.order.status !== 'delivered')
        throw new AppException('REVIEW_NOT_ELIGIBLE', 'Reviews require a delivered purchase', 422)
      if (await Review.query({ client: trx }).where('order_item_id', item.id).first())
        throw new AppException('REVIEW_EXISTS', 'This purchase already has a review')
      const review = await Review.create(
        {
          productId: item.productId,
          userId,
          orderItemId: item.id,
          rating: input.rating,
          body: input.body,
          status: 'pending',
        },
        { client: trx }
      )
      await review.refresh()
      return review
    })
  }
  async update(userId: number, id: number, input: { rating?: number; body?: string }) {
    return db.transaction(async (trx) => {
      const review = await Review.query({ client: trx })
        .where('user_id', userId)
        .where('id', id)
        .forUpdate()
        .first()
      if (!review) throw new AppException('REVIEW_NOT_FOUND', 'Review not found', 404)
      review.merge({
        ...input,
        status: 'pending',
        moderatedBy: null,
        moderatedAt: null,
        moderationNote: null,
      })
      await review.save()
      return review
    })
  }
  adminList(filters: { status?: string; page?: number; perPage?: number }) {
    const query = Review.query()
    if (filters.status) query.where('status', filters.status)
    return query.orderBy('id', 'desc').paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  async moderate(adminId: number, id: number, status: 'approved' | 'rejected', note: string) {
    return db.transaction(async (trx) => {
      await requireAdmin(trx, adminId, 'review.moderate')
      const review = await Review.query({ client: trx }).where('id', id).forUpdate().first()
      if (!review) throw new AppException('REVIEW_NOT_FOUND', 'Review not found', 404)
      const before = review.status
      await review
        .merge({ status, moderatedBy: adminId, moderatedAt: DateTime.utc(), moderationNote: note })
        .save()
      await AuditLog.create(
        {
          action: 'review.moderated',
          targetType: 'review',
          targetId: String(id),
          oldValues: { status: before },
          newValues: { status },
          actorType: 'admin',
          actorAdminId: adminId,
        },
        { client: trx }
      )
      return review
    })
  }
  async report(userId: number, reviewId: number, reason: string) {
    return db.transaction(async (trx) => {
      const review = await Review.query({ client: trx })
        .where('id', reviewId)
        .where('status', 'approved')
        .forUpdate()
        .first()
      if (!review) throw new AppException('REVIEW_NOT_FOUND', 'Review not found', 404)
      if (
        !(await new ProductsService()
          .publicQuery()
          .useTransaction(trx)
          .where('products.id', review.productId)
          .first())
      )
        throw new AppException('REVIEW_NOT_FOUND', 'Review not found', 404)
      const previous = await ReviewReport.query({ client: trx })
        .where('review_id', reviewId)
        .where('user_id', userId)
        .first()
      if (previous) return previous
      const report = await ReviewReport.create(
        { reviewId, userId, reason, status: 'pending' },
        { client: trx }
      )
      await report.refresh()
      return report
    })
  }
  reports(filters: { status?: string; page?: number; perPage?: number }) {
    const query = ReviewReport.query()
    if (filters.status) query.where('status', filters.status)
    return query.orderBy('id', 'desc').paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  async decideReport(adminId: number, id: number, status: 'resolved' | 'dismissed', note: string) {
    return db.transaction(async (trx) => {
      await requireAdmin(trx, adminId, 'review_report.update')
      const initial = await ReviewReport.find(id, { client: trx })
      if (!initial) throw new AppException('REPORT_NOT_FOUND', 'Review report not found', 404)
      const review = await Review.query({ client: trx })
        .where('id', initial.reviewId)
        .forUpdate()
        .firstOrFail()
      const report = await ReviewReport.query({ client: trx })
        .where('id', id)
        .forUpdate()
        .firstOrFail()
      if (report.status !== 'pending') {
        if (report.status === status) return report
        throw new AppException('REPORT_ALREADY_REVIEWED', 'This report was already reviewed')
      }
      if (status === 'resolved')
        await review
          .merge({
            status: 'rejected',
            moderatedBy: adminId,
            moderatedAt: DateTime.utc(),
            moderationNote: note,
          })
          .save()
      await report.merge({ status, reviewedBy: adminId, reviewedAt: DateTime.utc() }).save()
      await AuditLog.create(
        {
          action: 'review_report.reviewed',
          targetType: 'review_report',
          targetId: String(id),
          newValues: { status },
          actorType: 'admin',
          actorAdminId: adminId,
        },
        { client: trx }
      )
      return report
    })
  }
}

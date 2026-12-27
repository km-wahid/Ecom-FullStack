import { BaseTransformer } from '@adonisjs/core/transformers'
import type ReviewReport from '#models/review_report'
export default class ReportReceiptTransformer extends BaseTransformer<ReviewReport> {
  toObject() {
    return this.pick(this.resource, ['id', 'status'])
  }
}

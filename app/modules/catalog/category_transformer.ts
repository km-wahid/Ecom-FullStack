import type Category from '#models/category'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class CategoryTransformer extends BaseTransformer<Category> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'parentId',
      'name',
      'slug',
      'description',
      'isVisible',
      'sortOrder',
      'seoTitle',
      'seoDescription',
    ])
  }
}

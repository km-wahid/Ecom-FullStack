import type Brand from '#models/brand'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class BrandTransformer extends BaseTransformer<Brand> {
  toObject() {
    return this.pick(this.resource, ['id', 'name', 'slug', 'isActive'])
  }
}

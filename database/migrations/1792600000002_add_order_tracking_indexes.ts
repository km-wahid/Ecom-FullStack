import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(
      "CREATE INDEX orders_owner_phone ON orders (user_id, (contact_snapshot->>'phone'))"
    )
    this.schema.raw('CREATE INDEX orders_status_placed_at ON orders (status, placed_at)')
  }

  async down() {
    this.schema.raw('DROP INDEX orders_status_placed_at')
    this.schema.raw('DROP INDEX orders_owner_phone')
  }
}

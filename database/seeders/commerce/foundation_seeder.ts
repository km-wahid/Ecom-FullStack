import { seedAccess } from '../access/access_seeder.js'
import { encodeJson } from '../../../app/helpers/database_values.js'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import { defaultReservationPolicy } from '../../../app/modules/orders/commerce_rules.js'

// Run only after explicit schema/data approval. No staff credentials are seeded.
export default class FoundationSeeder extends BaseSeeder {
  async run() {
    await db.transaction(async (trx) => {
      await seedAccess(trx)
      await trx
        .table('settings')
        .insert({
          key: 'inventory.reservation_policy',
          value: encodeJson(defaultReservationPolicy),
        })
        .onConflict('key')
        .ignore()
      // Advance methods remain unconfigured until real recipient instructions exist.
      await trx
        .table('payment_methods')
        .insert({
          code: 'cod',
          name: 'Cash on delivery',
          kind: 'cod',
          instructions: encodeJson({}),
        })
        .onConflict('code')
        .ignore()
    })
  }
}

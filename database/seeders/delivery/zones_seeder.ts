import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import DeliveryArea from '#models/delivery_area'
import DeliveryZone from '#models/delivery_zone'
import DeliveryZoneArea from '#models/delivery_zone_area'
import locations from './data/bangladesh.json' with { type: 'json' }

export default class DeliveryZonesSeeder extends BaseSeeder {
  async run() {
    await db.transaction(async (trx) => {
      const divisions = await DeliveryArea.query({ client: trx })
        .whereNull('parent_id')
        .where('kind', 'division')
        .where('is_active', true)
        .whereIn(
          'name',
          locations.divisions.map(([, name]) => name)
        )
      const city = await DeliveryArea.query({ client: trx })
        .whereIn('code', ['BD-CITY-DNCC', 'BD-CITY-DSCC'])
        .where('is_active', true)
      if (divisions.length !== locations.divisions.length || city.length !== 2)
        throw new Error('Seed the Bangladesh delivery areas before configuring delivery zones')

      for (const { areas, ...attributes } of [
        { name: 'Dhaka City', fee: '6000', minDays: 1, maxDays: 2, areas: city },
        { name: 'Outside Dhaka City', fee: '12000', minDays: 3, maxDays: 5, areas: divisions },
      ]) {
        const zone = await DeliveryZone.updateOrCreate(
          { name: attributes.name },
          { ...attributes, freeDeliveryThreshold: null, codAvailable: true, isActive: true },
          { client: trx }
        )
        const areaIds = areas.map((area) => area.id)
        // The nearest mapped ancestor wins, so city coverage overrides the division rate.
        const conflict = await DeliveryZoneArea.query({ client: trx })
          .whereIn('area_id', areaIds)
          .whereNot('zone_id', zone.id)
          .first()
        if (conflict)
          throw new Error(`Delivery area ${conflict.areaId} is already mapped to another zone`)
        for (const areaId of areaIds)
          await DeliveryZoneArea.firstOrCreate({ areaId }, { zoneId: zone.id }, { client: trx })
      }
    })
  }
}

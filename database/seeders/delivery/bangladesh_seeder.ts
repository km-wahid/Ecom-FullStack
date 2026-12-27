import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import DeliveryArea from '#models/delivery_area'
import locations from './data/bangladesh.json' with { type: 'json' }

export default class BangladeshSeeder extends BaseSeeder {
  async run() {
    await db.transaction(async (trx) => {
      const areas = await DeliveryArea.query({ client: trx })
      const byCode = new Map(areas.map((area) => [area.code, area]))
      const nameKey = (kind: string, parentId: number | null, name: string) =>
        JSON.stringify([kind, parentId, name.trim().toLowerCase()])
      const byName = new Map(
        areas.map((area) => [nameKey(area.kind, area.parentId, area.name), area])
      )
      const ids = new Map<string, number>()
      async function add(code: string, name: string, kind: string, parentCode?: string) {
        const parentId = parentCode ? ids.get(parentCode) : null
        if (parentId === undefined) throw new Error(`Missing parent for ${code}`)
        const key = nameKey(kind, parentId, name)
        const existing = byCode.get(code)
        if (existing && (existing.kind !== kind || existing.parentId !== parentId))
          throw new Error(`Existing area has a different hierarchy: ${code}`)
        const area =
          existing ??
          byName.get(key) ??
          (await DeliveryArea.create(
            { code, name, kind, parentId, isActive: true },
            { client: trx }
          ))
        ids.set(code, area.id)
        byName.set(key, area)
      }

      for (const [id, name] of locations.divisions) await add(`BD-DIV-${id}`, name, 'division')
      for (const [id, name, division] of locations.districts)
        await add(`BD-DIST-${id}`, name, 'district', `BD-DIV-${division}`)
      for (const [id, name, district] of locations.upazilas)
        await add(`BD-UPZ-${id}`, name, 'upazila', `BD-DIST-${district}`)

      // City corporations occupy the same hierarchy level as upazilas.
      for (const [direction, code] of [
        ['North', 'DNCC'],
        ['South', 'DSCC'],
      ] as const) {
        const localities = locations.dhaka.filter(([, corporation]) => corporation === direction)
        await add(`BD-CITY-${code}`, `Dhaka ${direction} City Corporation`, 'upazila', 'BD-DIST-1')
        for (const [name] of localities) {
          const slug = name
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
          await add(`BD-${code}-${slug}`, name, 'area', `BD-CITY-${code}`)
        }
      }
    })
  }
}

import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import DeliveryArea from '#models/delivery_area'
import DeliveryZone from '#models/delivery_zone'
import DeliveryZoneArea from '#models/delivery_zone_area'
import AppException from '#exceptions/app_exception'
import type { NewArea, NewZone, AreaFilters } from '#validators/delivery'
import { moneyValue } from '../catalog/catalog_rules.js'
const ranks: Record<string, number> = { division: 0, district: 1, upazila: 2, area: 3 }
function liveArea(query: ModelQueryBuilderContract<typeof DeliveryArea>, depth = 3) {
  query.where('is_active', true)
  if (depth === 0) return query.whereNull('parent_id')
  return query.where((ancestor) =>
    ancestor
      .whereNull('parent_id')
      .orWhereIn('parent_id', liveArea(DeliveryArea.query().select('id'), depth - 1))
  )
}
export default class DeliveryService {
  areas(filters: AreaFilters, admin = false) {
    const query = DeliveryArea.query()
    if (!admin) liveArea(query)
    if (filters.parentId !== undefined || !filters.q) {
      if (filters.parentId) query.where('parent_id', filters.parentId)
      else query.whereNull('parent_id')
    }
    if (filters.q) {
      const term = `%${filters.q.replace(/[\\%_]/g, '\\$&')}%`
      query.whereRaw("lower(name) like lower(?) escape '\\'", [term])
    }
    return query
      .orderBy('name')
      .orderBy('id')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }
  async path(id: number, trx?: TransactionClientContract) {
    const path: DeliveryArea[] = []
    const visited = new Set<number>()
    let current: number | null = id
    while (current !== null) {
      if (visited.has(current) || path.length >= 4)
        throw new AppException('DELIVERY_CONFIGURATION', 'Delivery hierarchy needs review', 503)
      visited.add(current)
      const area = await DeliveryArea.query(trx ? { client: trx } : {})
        .where('id', current)
        .where('is_active', true)
        .first()
      if (!area)
        throw new AppException('DELIVERY_UNAVAILABLE', 'This delivery area is unavailable', 422)
      path.push(area)
      current = area.parentId
    }
    return path
  }
  checkoutRates(trx?: TransactionClientContract) {
    return DeliveryZone.query(trx ? { client: trx } : {})
      .where('is_active', true)
      .where('cod_available', true)
      .orderBy('fee')
      .orderBy('id')
  }
  async options(areaId: number, trx?: TransactionClientContract) {
    const path = await this.path(areaId, trx)
    const mappings = await DeliveryZoneArea.query(trx ? { client: trx } : {}).whereIn(
      'area_id',
      path.map((area) => area.id)
    )
    const mapping = path.map((area) => mappings.find((row) => row.areaId === area.id)).find(Boolean)
    const zone = mapping
      ? await DeliveryZone.query(trx ? { client: trx } : {})
          .where('id', mapping.zoneId)
          .where('is_active', true)
          .first()
      : null
    if (!zone)
      throw new AppException('DELIVERY_UNAVAILABLE', 'No delivery zone serves this address', 422)
    return { zone, areaPath: path.reverse() }
  }
  async saveArea(input: Partial<NewArea>, id?: number) {
    return db.transaction(async (trx) => {
      // A hierarchy edit must see one stable tree, including edits to other branches.
      const areas = await DeliveryArea.query({ client: trx }).orderBy('id').forUpdate()
      let area = id ? areas.find((row) => row.id === id) : new DeliveryArea()
      if (!area) throw new AppException('AREA_NOT_FOUND', 'Delivery area not found', 404)
      area.useTransaction(trx)
      area.merge(input)
      let parentId = area.parentId ?? null
      const seen = new Set<number>(id ? [id] : [])
      let childRank = ranks[area.kind]
      while (parentId !== null) {
        if (seen.has(parentId))
          throw new AppException('AREA_CYCLE', 'A delivery area cannot descend from itself', 422)
        seen.add(parentId)
        const parent = areas.find((row) => row.id === parentId)
        if (!parent) throw new AppException('AREA_NOT_FOUND', 'Parent delivery area not found', 404)
        if (ranks[parent.kind] >= childRank)
          throw new AppException(
            'INVALID_AREA_HIERARCHY',
            'Parent areas must have a broader kind than their children',
            422
          )
        childRank = ranks[parent.kind]
        parentId = parent.parentId
      }
      if (id && areas.some((row) => row.parentId === id && ranks[row.kind] <= ranks[area.kind]))
        throw new AppException(
          'INVALID_AREA_HIERARCHY',
          'The area kind conflicts with existing child areas',
          422
        )
      await area.save()
      await area.refresh()
      return area
    })
  }
  zones(page = 1, perPage = 20) {
    return DeliveryZone.query().orderBy('id').paginate(page, perPage)
  }
  async zone(id: number) {
    const zone = await DeliveryZone.find(id)
    if (!zone) throw new AppException('ZONE_NOT_FOUND', 'Delivery zone not found', 404)
    const mappings = await DeliveryZoneArea.query().where('zone_id', id).orderBy('area_id')
    return { zone, areaIds: mappings.map((row) => row.areaId) }
  }
  async saveZone(input: Partial<NewZone>, id?: number) {
    if (input.fee !== undefined) moneyValue(input.fee)
    if (input.freeDeliveryThreshold !== undefined && input.freeDeliveryThreshold !== null)
      moneyValue(input.freeDeliveryThreshold)
    return db.transaction(async (trx) => {
      const zone = id
        ? await DeliveryZone.query({ client: trx }).where('id', id).forUpdate().first()
        : new DeliveryZone()
      if (!zone) throw new AppException('ZONE_NOT_FOUND', 'Delivery zone not found', 404)
      zone.useTransaction(trx)
      zone.merge(input)
      if (zone.minDays > zone.maxDays)
        throw new AppException(
          'INVALID_DELIVERY_DAYS',
          'Maximum delivery days cannot be below minimum days',
          422
        )
      await zone.save()
      await zone.refresh()
      return zone
    })
  }
  async replaceAreas(id: number, ids: number[]) {
    await db.transaction(async (trx) => {
      const zones = await DeliveryZone.query({ client: trx }).orderBy('id').forUpdate()
      if (!zones.some((zone) => zone.id === id))
        throw new AppException('ZONE_NOT_FOUND', 'Delivery zone not found', 404)
      const areas = ids.length
        ? await DeliveryArea.query({ client: trx }).whereIn('id', ids).orderBy('id').forUpdate()
        : []
      if (areas.length !== ids.length || new Set(ids).size !== ids.length)
        throw new AppException('INVALID_ZONE_AREAS', 'Area IDs must exist and be unique', 422)
      if (
        ids.length &&
        (await DeliveryZoneArea.query({ client: trx })
          .whereIn('area_id', ids)
          .whereNot('zone_id', id)
          .first())
      )
        throw new AppException(
          'AREA_ALREADY_MAPPED',
          'Remove the area from its current zone before assigning it here'
        )
      await DeliveryZoneArea.query({ client: trx }).where('zone_id', id).delete()
      for (const areaId of ids)
        await DeliveryZoneArea.create({ zoneId: id, areaId }, { client: trx })
    })
    return this.zone(id)
  }
}

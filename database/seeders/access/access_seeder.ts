import { adminOperationPermissions, legacyGrants } from '#modules/accounts/permission_catalog'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export async function seedAccess(trx: TransactionClientContract) {
  const keys = [
    ...new Set([
      ...Object.values(adminOperationPermissions).filter((key) => key !== 'access.administer'),
      ...legacyGrants['payment.review'],
      ...legacyGrants['order.refund'],
    ]),
  ]
  await trx
    .table('permissions')
    .insert(keys.map((key) => ({ key, module: key.split('.')[0] })))
    .onConflict('key')
    .ignore()
  // Replace historical bundle assignments once, including those on custom roles.
  for (const [bundle, grants] of Object.entries(legacyGrants)) {
    const old = await trx.from('permissions').where('key', bundle).first()
    if (!old || grants.every((key) => key === bundle)) continue
    const roles = await trx.from('role_permissions').where('permission_id', old.id)
    const permissions = await trx.from('permissions').whereIn('key', grants)
    for (const role of roles) {
      await trx
        .table('role_permissions')
        .insert(
          permissions.map((permission) => ({ role_id: role.role_id, permission_id: permission.id }))
        )
        .onConflict(['role_id', 'permission_id'])
        .ignore()
    }
    await trx.from('role_permissions').where('permission_id', old.id).delete()
    await trx.from('permissions').where('id', old.id).delete()
  }
  const roles: Record<string, string[]> = {
    owner: keys,
    order_manager: [...legacyGrants['order.manage'], ...legacyGrants['support.manage']],
    catalog_manager: [...legacyGrants['catalog.manage'], 'inventory.adjust'],
    payment_reviewer: [...legacyGrants['payment.review'], ...legacyGrants['order.refund']],
  }
  for (const [slug, grants] of Object.entries(roles)) {
    await trx
      .table('roles')
      .insert({ slug, name: slug.replaceAll('_', ' '), is_system: true })
      .onConflict('slug')
      .ignore()
    const role = await trx.from('roles').where('slug', slug).firstOrFail()
    if (!role.is_system) continue
    const rows = await trx.from('permissions').whereIn('key', grants)
    await trx
      .table('role_permissions')
      .insert(rows.map((row) => ({ role_id: role.id, permission_id: row.id })))
      .onConflict(['role_id', 'permission_id'])
      .ignore()
  }
}

// Explicit provisioning only; never creates staff or payment configuration.
export default class AccessSeeder extends BaseSeeder {
  async run() {
    await db.transaction(seedAccess)
  }
}

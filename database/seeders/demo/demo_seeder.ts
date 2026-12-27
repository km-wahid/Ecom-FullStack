import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import Admin from '#models/admin'
import { seedDemoCatalog } from '../catalog/demo_catalog_seeder.js'
import { seedAccess } from '../access/access_seeder.js'

// Opt in explicitly with --files; never use demo accounts in production.
export default class DemoSeeder extends BaseSeeder {
  static environment = ['development', 'test']

  async run() {
    const credentials = await db.transaction(async (trx) => {
      await seedAccess(trx)
      const email = 'admin.demo@chinashop.test'
      let admin = await Admin.query({ client: trx }).where('email', email).first()
      let password: string | undefined
      if (!admin) {
        password = randomBytes(24).toString('base64url')
        admin = await Admin.create(
          { fullName: 'Demo Administrator', email, password, isSuperAdmin: true, status: 'active' },
          { client: trx }
        )
        const owner = await trx.from('roles').where('slug', 'owner').firstOrFail()
        await trx.table('admin_roles').insert({ admin_id: admin.id, role_id: owner.id })
      }

      return password ? { email, password } : null
    })

    if (credentials) {
      await mkdir(app.tmpPath(), { recursive: true })
      await writeFile(app.tmpPath('demo-admin.json'), JSON.stringify(credentials, null, 2), {
        mode: 0o600,
      })
      console.log('Demo admin credentials saved privately to tmp/demo-admin.json')
    } else {
      console.log('Existing demo admin preserved; its password and permissions were not changed.')
    }
    await seedDemoCatalog()
  }
}

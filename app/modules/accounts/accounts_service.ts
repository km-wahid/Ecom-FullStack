import { createHmac } from 'node:crypto'
import { DateTime } from 'luxon'
import env from '#start/env'
import hash from '@adonisjs/core/services/hash'
import User from '#models/user'
import Admin from '#models/admin'
import AppException from '#exceptions/app_exception'
import limiter from '@adonisjs/limiter/services/main'

export function authRateKey(...parts: string[]) {
  return createHmac('sha256', env.get('APP_KEY').release())
    .update(JSON.stringify(parts))
    .digest('hex')
}

export function requireActive(account: User | Admin) {
  if (account.status !== 'active' || account.deletedAt) {
    throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
  }
}

export default class AccountsService {
  async signup(input: {
    fullName: string
    email: string
    password: string
    phone?: string | null
  }) {
    // The unique database constraint also handles concurrent registrations.
    return User.create({
      fullName: input.fullName,
      email: input.email,
      password: input.password,
      phone: input.phone ?? null,
      status: 'active',
    })
  }

  async loginCustomer(email: string, password: string, ip: string, legacyOnly = false) {
    return this.verify('customer', email, ip, async () => {
      const user = await User.verifyCredentials(email, password)
      if (legacyOnly && user.phoneVerifiedAt)
        throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
      return user
    })
  }

  async loginCustomerByPhone(phone: string, password: string, ip: string) {
    return this.verify('customer', phone, ip, async () => {
      const user = await User.query()
        .where('phone', phone)
        .whereNotNull('phone_verified_at')
        .first()
      if (!user) await hash.make(password)
      if (!user || !(await hash.verify(user.password, password)))
        throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
      return user
    })
  }

  async loginAdmin(email: string, password: string, ip: string) {
    return this.verify('admin', email, ip, () => Admin.verifyCredentials(email, password))
  }

  private async verify<T extends User | Admin>(
    actor: string,
    email: string,
    ip: string,
    verify: () => Promise<T>
  ): Promise<T> {
    const failures = limiter.use({ requests: 5, duration: '15 minutes' })
    const [error, account] = await failures.penalize(
      authRateKey('credentials', actor, email, ip),
      async () => {
        let found: T
        try {
          found = await verify()
        } catch (cause) {
          if (cause instanceof Error && 'code' in cause && cause.code === 'E_INVALID_CREDENTIALS') {
            throw new AppException('INVALID_CREDENTIALS', 'Invalid credentials', 401)
          }
          throw cause
        }
        requireActive(found)
        found.lastLoginAt = DateTime.utc()
        await found.save()
        return found
      }
    )
    if (error) throw error
    return account!
  }

  async updateAdminName(admin: Admin, fullName: string) {
    admin.fullName = fullName
    await admin.save()
  }

  async updateProfile(user: User, input: { fullName?: string; phone?: string | null }) {
    // Select fields explicitly even if validation rules change later.
    if (input.fullName !== undefined) user.fullName = input.fullName
    if (input.phone !== undefined) user.phone = input.phone
    await user.save()
    return user
  }
}

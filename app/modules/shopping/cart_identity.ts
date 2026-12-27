import { randomBytes } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { requireActive } from '../accounts/accounts_service.js'
import type { CartOwner } from './cart_service.js'
export const guestCartCookie = 'chinashop-guest-cart'
export function guestCartToken(request: HttpContext['request']): string | undefined {
  const value = request.cookie(guestCartCookie)
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) ? value : undefined
}
export async function cartOwner({ auth, request, response }: HttpContext): Promise<CartOwner> {
  const customer = auth.use('customer')
  if (await customer.check()) {
    const user = customer.getUserOrFail()
    requireActive(user)
    return { userId: user.id }
  }
  let token = guestCartToken(request)
  if (!token) token = randomBytes(32).toString('hex')
  response.cookie(guestCartCookie, token, {
    httpOnly: true,
    secure: app.inProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: '30 days',
  })
  return { guestToken: token }
}

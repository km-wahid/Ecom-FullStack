import vine from '@vinejs/vine'
import { orderPhone } from './commerce.js'

const code = () =>
  vine
    .string()
    .regex(/^\d{6}$/)
    .meta({ writeOnly: true })
const password = () => vine.string().minLength(8).maxLength(128)
const currentPassword = () => vine.string().minLength(1).maxLength(128).meta({ writeOnly: true })
const challenge = () => ({ challengeId: vine.string().uuid(), code: code() })

export const startPublicPhoneValidator = vine.create({
  phone: orderPhone(),
  purpose: vine.enum(['signup', 'reset']),
})
export const startPhoneChangeValidator = vine.create({ phone: orderPhone() })
export const confirmPhoneChangeValidator = vine.create({
  ...challenge(),
  currentPassword: currentPassword(),
})
export const phonePasswordResetValidator = vine.create({
  ...challenge(),
  password: password().meta({ writeOnly: true }),
  passwordConfirmation: password().sameAs('password').meta({ writeOnly: true }),
})
export const customerPasswordChangeValidator = vine.create({
  currentPassword: currentPassword(),
  password: password().meta({ writeOnly: true }),
  passwordConfirmation: password().sameAs('password').meta({ writeOnly: true }),
})

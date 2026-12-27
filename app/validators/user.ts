import vine from '@vinejs/vine'
import { orderPhone } from './commerce.js'

const email = () => vine.string().trim().toLowerCase().email().maxLength(254)
const fullName = () => vine.string().trim().minLength(1).maxLength(120)
const password = () => vine.string().minLength(8).maxLength(128)
const phone = () =>
  vine
    .string()
    .trim()
    .regex(/^\+8801[3-9]\d{8}$/)

export const signupValidator = vine.create({
  fullName: fullName(),
  email: email().optional(),
  challengeId: vine.string().uuid().optional(),
  code: vine
    .string()
    .regex(/^\d{6}$/)
    .optional(),
  password: password().meta({ writeOnly: true }),
  passwordConfirmation: password().sameAs('password').meta({ writeOnly: true }),
  phone: orderPhone().nullable().optional(),
})
export const loginValidator = vine.create({
  email: email(),
  password: vine.string().minLength(1).maxLength(128).meta({ writeOnly: true }),
})
export const customerLoginValidator = vine.create({
  email: email().optional(),
  phone: orderPhone().optional(),
  password: vine.string().minLength(1).maxLength(128).meta({ writeOnly: true }),
})
export const profileValidator = vine.create({
  fullName: fullName().optional(),
  phone: phone().nullable().optional(),
})
export const adminProfileValidator = vine.create({ fullName: fullName() })
export const adminCreateValidator = vine.create({
  fullName: fullName(),
  email: email(),
  password: password().meta({ writeOnly: true }),
  passwordConfirmation: password().sameAs('password').meta({ writeOnly: true }),
})

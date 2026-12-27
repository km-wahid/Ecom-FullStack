import vine from '@vinejs/vine'
const password = () => vine.string().minLength(8).maxLength(128)
const code = () =>
  vine
    .string()
    .regex(/^(?:\d{6}|[a-f0-9]{32})$/)
    .meta({ writeOnly: true })
export const recoveryRequestValidator = vine.create({
  email: vine.string().trim().toLowerCase().email().maxLength(254),
})
export const passwordResetValidator = vine.create({
  token: vine
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .meta({ writeOnly: true }),
  password: password().meta({ writeOnly: true }),
  passwordConfirmation: password().sameAs('password').meta({ writeOnly: true }),
})
export const verificationTokenValidator = vine.create({
  token: vine
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .meta({ writeOnly: true }),
})
export const mfaSetupValidator = vine.create({ password: password().meta({ writeOnly: true }) })
export const mfaConfirmValidator = vine.create({
  password: password().meta({ writeOnly: true }),
  code: vine
    .string()
    .regex(/^\d{6}$/)
    .meta({ writeOnly: true }),
})
export const mfaCredentialValidator = vine.create({
  password: password().meta({ writeOnly: true }),
  code: code(),
})
export const mfaChallengeValidator = vine.create({ code: code() })

export const adminPasswordResetValidator = vine.create({
  token: vine
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .meta({ writeOnly: true }),
  password: vine.string().minLength(12).maxLength(128).meta({ writeOnly: true }),
  passwordConfirmation: vine
    .string()
    .minLength(12)
    .maxLength(128)
    .sameAs('password')
    .meta({ writeOnly: true }),
})

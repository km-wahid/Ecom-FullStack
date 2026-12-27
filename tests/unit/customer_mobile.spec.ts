import { test } from '@japa/runner'
import { signupValidator, customerLoginValidator } from '#validators/user'
import {
  confirmPhoneChangeValidator,
  phonePasswordResetValidator,
  startPublicPhoneValidator,
} from '#validators/customer_mobile'
import { claimOrderValidator } from '#validators/orders'

test('mobile signup accepts an optional email and normalizes Bangladesh numbers', async ({
  assert,
}) => {
  const challengeId = 'c9dde737-435f-4bfb-a4e9-1a2a84cf3f88'
  const input = await signupValidator.validate({
    fullName: 'Customer',
    phone: '01712 345678',
    password: 'correct-password',
    passwordConfirmation: 'correct-password',
    challengeId,
    code: '012345',
    phoneVerifiedAt: 'fake',
  })
  assert.equal(input.phone, '+8801712345678')
  assert.notProperty(input, 'email')
  assert.notProperty(input, 'phoneVerifiedAt')
  const login = await customerLoginValidator.validate({
    phone: '8801712345678',
    password: 'correct-password',
  })
  assert.equal(login.phone, input.phone)
  await assert.rejects(() =>
    startPublicPhoneValidator.validate({ phone: '+12025550101', purpose: 'signup' })
  )
  await assert.rejects(() => confirmPhoneChangeValidator.validate({ challengeId, code: '123456' }))
  await assert.rejects(() =>
    phonePasswordResetValidator.validate({
      challengeId,
      code: '123456',
      password: 'correct-password',
      passwordConfirmation: 'wrong-password',
    })
  )
})

test('guest order claim requires a private credential and ignores supplied ownership', async ({
  assert,
}) => {
  const orderId = 'ORDER' + 'A'.repeat(32)
  const accessCredential = 'a'.repeat(64)
  await assert.rejects(() => claimOrderValidator.validate({ orderId }))
  assert.deepEqual(await claimOrderValidator.validate({ orderId, accessCredential, userId: 15 }), {
    orderId,
    accessCredential,
  })
})

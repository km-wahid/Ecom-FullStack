import { expect, test } from '@playwright/test'
import { customer } from '../helpers/api-data'

test('mobile signup sends a code and accepts a verified number with no email', async ({ page }) => {
  const challengeId = 'c9dde737-435f-4bfb-a4e9-1a2a84cf3f88'
  const account = { ...customer, email: null, phoneVerifiedAt: '2026-12-27T10:00:00Z' }
  await page.route('**/api/v1/auth/customer-options', (route) =>
    route.fulfill({
      json: { data: { mobileEnabled: true, securityEnabled: true, emailRecoveryEnabled: true } },
    })
  )
  await page.route('**/api/v1/auth/mobile/challenges', (route) => {
    expect(route.request().postDataJSON()).toEqual({ purpose: 'signup', phone: '+8801712345678' })
    return route.fulfill({ status: 202, json: { data: { challengeId } } })
  })
  let signedIn = false
  await page.route('**/api/v1/auth/signup', (route) => {
    const body = route.request().postDataJSON()
    expect(body).toMatchObject({ phone: '+8801712345678', challengeId, code: '012345' })
    expect(body).not.toHaveProperty('email')
    signedIn = true
    return route.fulfill({
      status: 201,
      json: { data: { user: account, cartMergeAdjustments: [] } },
    })
  })
  await page.route('**/api/v1/account/profile', (route) =>
    signedIn
      ? route.fulfill({ json: { data: { user: account } } })
      : route.fulfill({ status: 401, json: {} })
  )
  await page.route('**/api/v1/wishlist', (route) =>
    route.fulfill({ json: { data: { products: [] } } })
  )
  await page.goto('/signup')
  await expect(page.getByLabel('Email (optional)', { exact: true })).toBeVisible()
  await page.getByLabel('Full name', { exact: true }).fill('Sample Customer')
  await page.getByLabel('Mobile number', { exact: true }).fill('01712345678')
  await page.getByLabel('Password', { exact: true }).fill('private-password')
  await page.getByLabel('Confirm password', { exact: true }).fill('private-password')
  await page.getByRole('button', { name: 'Send verification code' }).click()
  await page.getByLabel('SMS code', { exact: true }).fill('012345')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/account$/)
  const navigation = page.getByRole('navigation', { name: 'Account navigation' })
  await expect(navigation.getByRole('link', { name: 'Orders', exact: true })).toHaveAttribute(
    'href',
    '/account/orders'
  )
  await expect(navigation.getByRole('link', { name: 'Addresses' })).toHaveAttribute(
    'href',
    '/account/addresses'
  )
  const personal = page.getByRole('form', { name: 'Personal details' })
  await expect(personal.getByText('No email added')).toBeVisible()
  const security = page.getByRole('region', { name: 'Security' })
  await expect(security.getByRole('button', { name: 'Change mobile number' })).toBeVisible()
  await expect(security.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible()
  if (page.viewportSize()!.width < 700) {
    await page.setViewportSize({ width: 320, height: 700 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  await expect(page.getByText(/Mobile:.*Verified/)).toBeVisible()
})

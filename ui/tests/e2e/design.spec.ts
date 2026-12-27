import { expect, test } from '@playwright/test'

test('storefront surfaces, forms and buttons use the shared design tokens', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await expect(page.locator('.storefront')).toHaveCSS('background-color', 'rgb(248, 250, 252)')
  await expect(page.locator('.storefront')).toHaveCSS('color', 'rgb(15, 23, 42)')
  const explore = page.getByRole('link', { name: 'Explore the collection', exact: true })
  await expect(explore).toHaveCSS('background-color', 'rgb(194, 65, 12)')
  await expect(explore).toHaveCSS('font-weight', '700')
  if (testInfo.project.name === 'desktop') {
    await explore.hover()
    await expect(explore).toHaveCSS('background-color', 'rgb(154, 52, 18)')
  }
  await expect(page.getByRole('searchbox', { name: 'Search products' })).toBeVisible()
  await page.goto('/shop')
  const card = page.locator('article').filter({ hasText: 'Everyday stoneware mug' }).first()
  await expect(card).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(card).toHaveCSS('border-top-color', 'rgb(226, 232, 240)')
  await page.goto('/login')
  const password = page.getByLabel('Password', { exact: true })
  await expect(password).toHaveCSS('border-top-color', 'rgb(135, 150, 170)')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(password).toHaveAttribute('type', 'password')
  await page.keyboard.press('Shift+Tab')
  await expect(password).toBeFocused()
  await expect(password).toHaveCSS('outline-style', 'solid')
})

test('tablet navigation and content fit the viewport', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await page.setViewportSize({ width: 820, height: 1100 })
  for (const path of ['/', '/shop', '/login', '/cart', '/track-order', '/admin/login']) {
    await page.goto(path)
    await expect(page.locator('main')).toBeVisible()
    const dimensions = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ])
    expect(dimensions[0], path).toBeLessThanOrEqual(dimensions[1])
  }
})

test('compact shopping routes fit a 320px screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile')
  await page.setViewportSize({ width: 320, height: 680 })
  for (const path of ['/', '/shop', '/cart', '/checkout', '/login', '/signup']) {
    await page.goto(path)
    await expect(page.locator('main h1').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320)
  }
})

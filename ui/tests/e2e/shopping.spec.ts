import { category, pagination, product } from '../helpers/api-data'
import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
const slug = '/products/everyday-stoneware-mug'
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: 'test-session',
      value: randomUUID(),
      url: 'http://127.0.0.1:3011',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ])
})
async function addMug(page: import('@playwright/test').Page) {
  await page.goto(slug)
  await page.getByRole('button', { name: 'Chalk', exact: true }).click()
  await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Your shopping bag' })).toBeVisible()
  await page.keyboard.press('Escape')
}
async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill('customer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('private-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/account$/)
}

test('home retains its design tokens and fills the hero image frame', async ({ page }) => {
  await page.goto('/')
  const heading = page.getByRole('heading', { name: 'Good finds. For every day.' })
  await expect(heading).toHaveCSS('font-family', /Plus Jakarta Sans/)
  await expect(page.getByRole('link', { name: 'Explore the collection' })).toHaveCSS(
    'background-color',
    'rgb(194, 65, 12)'
  )
  const hero = page.getByRole('img', { name: 'Everyday lifestyle inspiration' })
  await expect(hero).toHaveCSS('object-fit', 'cover')
  await expect
    .poll(() =>
      hero.evaluate(
        (image) =>
          image.clientHeight > 0 && image.clientHeight === image.parentElement?.clientHeight
      )
    )
    .toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => window.innerWidth)
  )
})

test('desktop navigation opens category and account shortcuts', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile')
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Main navigation', exact: true })
  const header = page.getByRole('banner')
  await expect(header).not.toHaveCSS('box-shadow', 'none')
  await expect(navigation.getByRole('link', { name: 'Collections' }).locator('svg')).toHaveCount(1)
  expect(await navigation.evaluate((menu) => menu.clientWidth / window.innerWidth)).toBeGreaterThan(
    0.9
  )

  await navigation.getByRole('button', { name: 'All categories' }).click()
  const categories = page.getByRole('dialog').getByRole('navigation', { name: 'Browse categories' })
  await expect(categories.getByRole('link', { name: 'Shop all' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(navigation.getByRole('button', { name: 'All categories' })).toBeFocused()
  const account = page.locator('summary').filter({ hasText: 'Account' })
  await expect(header.getByRole('link', { name: /Wishlist/ })).toBeVisible()
  const arrow = account.locator('svg').last()
  const orders = page.getByRole('link', { name: 'Orders', exact: true })
  await expect(arrow).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)')
  await account.hover()
  await expect(orders).toBeVisible()
  await expect(arrow).toHaveCSS('transform', 'matrix(0, -1, 1, 0, 0, 0)')
  await page.mouse.move(0, 0)
  await expect(orders).toBeHidden()
  await account.focus()
  await account.press('Enter')
  await expect(orders).toBeVisible()
  await orders.click()
  await expect(page).toHaveURL(/\/account\/orders$/)
  await expect(page.getByRole('link', { name: 'Orders', exact: true })).toHaveCount(0)
})

test('catalog to persisted cart, delivery quote and idempotent COD confirmation', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Good finds. For every day.' })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search products' }).fill('stoneware')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('link', { name: 'Everyday stoneware mug', exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'Select an option', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Sand', exact: true }).click()
  await expect(page.getByLabel('Quantity', { exact: true })).toHaveValue('2')
  const increase = page.getByRole('button', { name: 'Increase quantity', exact: true })
  const decrease = page.getByRole('button', { name: 'Decrease quantity', exact: true })
  await expect(decrease).toBeDisabled()
  await increase.click()
  await expect(page.getByLabel('Quantity', { exact: true })).toHaveValue('3')
  await decrease.click()
  await expect(decrease).toBeDisabled()

  await expect(page.locator('.price')).toHaveText('৳650')
  await page.getByRole('button', { name: 'Olive Out of stock', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Out of stock', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Chalk', exact: true }).click()
  await expect(page.locator('.price')).toHaveText('৳690')
  await increase.click()
  await increase.click()
  await expect(increase).toBeDisabled()
  await decrease.click()
  await decrease.click()

  await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Open bag, 1 items' })).toBeVisible()
  await page.goto('/cart')
  await page.getByRole('link', { name: 'Continue to checkout' }).click()
  await page.getByRole('button', { name: 'Review order', exact: true }).click()
  await expect(page.getByText('Please enter your full name.')).toBeVisible()
  await expect(page.getByLabel('Full name', { exact: true })).toBeFocused()
  await page.getByLabel('Full name', { exact: true }).fill('Sample Customer')
  await page.getByLabel('Mobile number', { exact: true }).fill('01712345678')
  await page.getByRole('combobox', { name: 'Division', exact: true }).selectOption('21')
  await page.getByRole('combobox', { name: 'District', exact: true }).selectOption('22')
  await page.getByRole('combobox', { name: 'Thana / Upazila', exact: true }).selectOption('10')
  await page.getByLabel('Full delivery address', { exact: true }).fill('House 12, Road 3, Dhaka')
  await page.getByLabel('Delivery note (optional)').fill('Call at the gate')
  await page.getByRole('button', { name: 'Add another phone number' }).click()
  await page.getByLabel('Alternate mobile number (optional)').fill('01812 345678')
  await page.getByRole('link', { name: 'Back to your bag' }).click()
  await page.getByRole('link', { name: 'Continue to checkout' }).click()
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('Sample Customer')
  await page.getByRole('button', { name: 'Review order', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Review your details' })).toBeVisible()
  await expect(page.getByText('Total due on delivery: ৳750')).toBeVisible()
  const placeOrder = page
    .getByRole('complementary', { name: 'Order summary' })
    .getByRole('button', { name: 'Place COD order' })
  await expect(placeOrder).toHaveCSS('background-color', 'rgb(194, 65, 12)')
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    await placeOrder.hover()
    await expect(placeOrder).toHaveCSS('background-color', 'rgb(154, 52, 18)')
  }
  const orderId = randomUUID()
  const credential = 'f'.repeat(64)
  let firstRequest: unknown
  let attempts = 0
  const order = {
    publicId: orderId,
    orderNo: 'COD-TEST',
    currency: 'BDT',
    subtotal: '69000',
    discount: '0',
    deliveryFee: '6000',
    tax: '0',
    total: '75000',
    status: 'pending_confirmation',
    paymentStatus: 'unpaid',
    reservationExpiresAt: null,
    placedAt: null,
    confirmedAt: null,
    cancelledAt: null,
    contact: { name: 'Sample Customer', phone: '+8801712345678' },
    shipping: { areaId: 10, addressLine: 'House 12, Road 3', areaPath: [] },
    delivery: { zoneId: 1, name: 'Dhaka', minDays: 2, maxDays: 4, fee: '6000' },
    items: [],
    history: [],
  }
  await page.route('**/api/v1/orders', async (route) => {
    const body = route.request().postDataJSON()
    expect(body).toMatchObject({
      paymentMethodId: 1,
      deliveryZoneId: 1,
      items: [{ quantity: 1 }],
      shipping: {
        areaId: 10,
        addressLine: 'House 12, Road 3, Dhaka',
        instructions: 'Call at the gate',
      },
      contact: { alternatePhone: '+8801812345678' },
    })
    expect(body).not.toHaveProperty('total')
    attempts += 1
    if (attempts === 1) {
      firstRequest = body
      await route.abort()
      return
    }
    expect(body).toEqual(firstRequest)
    await route.fulfill({ status: 201, json: { data: { order, accessCredential: credential } } })
  })
  await page.route('**/api/v1/orders/' + orderId, async (route) => {
    expect(route.request().headers()['x-order-token']).toBe(credential)
    await route.fulfill({ json: { data: { order } } })
  })
  await placeOrder.click()
  await expect(page.getByRole('button', { name: 'Retry order placement' })).toBeVisible()
  await expect(page.getByText('We couldn’t confirm your order.', { exact: false })).toBeVisible()
  await expect(
    page.getByRole('complementary', { name: 'Order summary' }).getByRole('alert')
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open bag, 1 items' })).toBeVisible()
  await page.getByRole('button', { name: 'Retry order placement' }).click()
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible()
  await expect(page.getByText('Total: ৳750')).toBeVisible()
  expect(attempts).toBe(2)
  expect(page.url()).not.toContain(credential)
  expect(errors).toEqual([])
  await expect(page.getByRole('button', { name: 'Open bag, 0 items' })).toBeVisible()
  await page.goto('/cart')
  await expect(page.getByText('Your shopping bag is empty.')).toBeVisible()
})
test('guest wishlist and recent history persist, malformed storage is safe', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('chinashop-shopping-v2'))
      localStorage.setItem('chinashop-shopping-v2', '{bad json')
  })
  await page.goto('/wishlist')
  await expect(page.getByRole('heading', { name: 'Keep the good things close.' })).toBeVisible()
  await page.goto(slug)
  await page.getByRole('button', { name: 'Save Everyday stoneware mug to wishlist' }).click()
  await page.goto('/wishlist')
  await expect(
    page.getByRole('button', {
      name: 'Remove Everyday stoneware mug from wishlist',
    })
  ).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(
    page.getByRole('button', {
      name: 'Remove Everyday stoneware mug from wishlist',
    })
  ).toHaveAttribute('aria-pressed', 'true')
  await page
    .getByRole('button', {
      name: 'Remove Everyday stoneware mug from wishlist',
    })
    .click()
  await expect(page.getByRole('heading', { name: 'Keep the good things close.' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Recently viewed' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear history' }).click()
  await expect(page.getByRole('heading', { name: 'Recently viewed' })).toHaveCount(0)
})
test('cart preserves confirmed state after a failed mutation, merges variants correctly', async ({
  page,
}) => {
  await addMug(page)
  await page.goto(slug)
  await page.getByRole('button', { name: 'Chalk', exact: true }).click()
  await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.goto('/cart')
  await expect(page.getByRole('button', { name: 'Open bag, 2 items' })).toBeVisible()
  await page.route('**/api/v1/cart/items/*', (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({
          status: 409,
          json: {
            success: false,
            error: { code: 'STOCK', message: 'Quantity unavailable' },
          },
        })
      : route.continue()
  )
  await page.getByRole('button', { name: 'Increase Everyday stoneware mug quantity' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Quantity unavailable' })).toBeVisible()
  await expect(
    page.getByRole('spinbutton', { name: 'Everyday stoneware mug quantity' })
  ).toHaveValue('2')
  await page.unroute('**/api/v1/cart/items/*')
  await page.goto(slug)
  await page.getByRole('button', { name: 'Sand', exact: true }).click()
  await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.goto('/cart')
  await expect(page.locator('article')).toHaveCount(2)
})
test('URL filters, empty results, not-found and keyboard drawers', async ({ page }, testInfo) => {
  await page.goto('/shop?page=99')
  if (testInfo.project.name === 'mobile')
    await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const filters =
    testInfo.project.name === 'mobile'
      ? page.getByRole('dialog', { name: 'Filter products' })
      : page.getByRole('complementary', { name: 'Product filters' })
  await filters.getByLabel('In stock only').check()
  await filters.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/available=true/)
  await expect(page).not.toHaveURL(/page=99/)
  await page.getByLabel('Sort products').selectOption('price-desc')
  await expect(page).toHaveURL(/sort=price-desc/)
  await page.goto('/search?q=no-such-product')
  await expect(page.getByRole('heading', { name: 'No finds just yet' })).toBeVisible()
  await page.goto(slug)
  if (testInfo.project.name === 'desktop') {
    const photo = page.getByRole('img', { name: 'Sand mug', exact: true }).first()
    await photo.hover({ position: { x: 60, y: 60 } })
    await expect(photo).toHaveCSS('transform', 'matrix(1.8, 0, 0, 1.8, 0, 0)')
    await page.mouse.move(0, 0)
    await expect(photo).toHaveCSS('transform', 'none')
  }
  await page.getByRole('button', { name: 'Enlarge product image' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Everyday stoneware mug', exact: true })
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Enlarge product image' })).toBeFocused()
  await page.goto('/products/missing')
  await expect(page.getByRole('heading', { name: 'We couldn’t find that page.' })).toBeVisible()
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'A little room for good things.' })).toBeVisible()
  if (testInfo.project.name === 'mobile') {
    const opener = page.getByRole('button', { name: 'Open navigation' })
    await opener.click()
    await expect(opener).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(opener).toBeFocused()
  }
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  )
})
test('login merges guest wishlist and supports profile, addresses and logout', async ({ page }) => {
  await page.goto(slug)
  await page.getByRole('button', { name: 'Save Everyday stoneware mug to wishlist' }).click()
  await login(page)
  await page.getByLabel('Full name', { exact: true }).fill('Updated Customer')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Profile saved.')).toBeVisible()
  await page.goto('/wishlist')
  await expect(
    page.getByRole('button', {
      name: 'Remove Everyday stoneware mug from wishlist',
    })
  ).toBeVisible()
  await page.goto('/account/addresses')
  await page.getByLabel('Address label').fill('Home')
  await page.getByLabel('Recipient name').fill('Sample Customer')
  await page.getByLabel('Mobile number').fill('01712345678')
  await page.getByRole('combobox', { name: 'Delivery area', exact: true }).selectOption('10')
  await page.getByLabel('House, road and area').fill('House 12, Road 3')
  await page.getByRole('button', { name: 'Save address', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
  await page.goto('/account')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
})
test('public review reporting and editing existing reviews', async ({ page }) => {
  await login(page)
  await page.goto(slug)
  await expect(page.getByText('Useful for daily tea.')).toBeVisible()
  await page.getByLabel('Reason for reporting review 1').fill('Please check this review')
  await page.getByRole('button', { name: 'Report review 1', exact: true }).click()
  await expect(page.getByText(/Report received/)).toBeVisible()
  await page.goto('/account/reviews')
  await page.getByRole('textbox', { name: 'Your review', exact: true }).fill('Updated review text')
  await page.getByRole('button', { name: 'Update review', exact: true }).click()
  await expect(page.getByText('Status: pending')).toBeVisible()
  await expect(page.getByText('Review updated and submitted for moderation.')).toBeVisible()
})
test('guest ticket credential stays out of URLs and authorizes replies', async ({ page }) => {
  await page.goto('/support')
  await page.getByLabel('Your name').fill('Guest Customer')
  await page.getByLabel('Contact email').fill('guest@example.com')
  await page.getByLabel('Subject', { exact: true }).fill('Product question')
  await page.getByLabel('Message', { exact: true }).fill('Can you tell me more?')
  await page.getByRole('button', { name: 'Create support ticket' }).click()
  await expect(page.getByRole('heading', { name: 'Ticket created' })).toBeVisible()
  await expect(page.locator('code')).toHaveText('a'.repeat(64))
  await page.getByRole('link', { name: 'Open your ticket' }).click()
  await expect(page.getByText('Can you tell me more?')).toBeVisible()
  await page.getByLabel('Your reply').fill('Thank you for your help')
  await page.getByRole('button', { name: 'Send reply' }).click()
  await expect(page.getByText('Thank you for your help')).toBeVisible()
  expect(page.url()).not.toContain('a'.repeat(64))
  await page.reload()
  await expect(page.getByText('Thank you for your help')).toBeVisible()
  await page.getByRole('button', { name: 'Forget this ticket credential' }).click()
  await expect(page.getByLabel('Ticket access credential')).toBeVisible()
})

test('guest saved-product requests run only for nonempty lists on pages that display them', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/')) requests.push(request.url())
  })
  await page.goto('/wishlist')
  await expect(page.getByRole('heading', { name: 'Keep the good things close.' })).toBeVisible()
  expect(
    requests.filter((url) =>
      /\/wishlist\/resolve|\/recently-viewed\/resolve|\/csrf-token/.test(url)
    )
  ).toEqual([])
  await page.goto(slug)
  await expect
    .poll(() => requests.filter((url) => url.includes('/recently-viewed/resolve')).length)
    .toBeGreaterThan(0)
  await page
    .getByRole('button', {
      name: 'Save Everyday stoneware mug to wishlist',
      exact: true,
    })
    .click()
  await expect(
    page.getByRole('button', {
      name: 'Remove Everyday stoneware mug from wishlist',
      exact: true,
    })
  ).toBeVisible()
  expect(requests.filter((url) => url.includes('/wishlist/resolve'))).toEqual([])
  const recentRequests = requests.filter((url) => url.includes('/recently-viewed/resolve')).length
  await page.goto('/wishlist')
  await expect(page.getByRole('button', { name: 'Clear wishlist', exact: true })).toBeVisible()
  expect(requests.filter((url) => url.includes('/recently-viewed/resolve'))).toHaveLength(
    recentRequests
  )
  const before = requests.filter((url) => url.includes('/wishlist/resolve')).length
  await page.getByRole('button', { name: 'Clear wishlist', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Keep the good things close.' })).toBeVisible()
  expect(requests.filter((url) => url.includes('/wishlist/resolve'))).toHaveLength(before)
})

test('products without photos render a fallback without an empty image source', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/products/mug-without-photos')
  await expect(
    page.getByRole('heading', { name: 'Everyday stoneware mug', exact: true })
  ).toBeVisible()
  await expect(page.getByRole('img', { name: 'Everyday stoneware mug', exact: true })).toHaveText(
    'Image unavailable'
  )
  await expect(
    page.getByRole('button', { name: 'Enlarge product image', exact: true })
  ).toBeDisabled()
  expect(errors.filter((error) => /missing required.*src|empty string.*src/i.test(error))).toEqual(
    []
  )
})

test('signup respects Retry-After and does not automatically repeat a rate-limited submission', async ({
  page,
}) => {
  await page.clock.install()
  let submissions = 0
  await page.route('**/api/v1/auth/signup', async (route) => {
    submissions++
    if (submissions === 1)
      await route.fulfill({
        status: 429,
        headers: { 'Retry-After': '2' },
        json: {
          success: false,
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many signup attempts. Please wait.',
          },
        },
      })
    else await route.continue()
  })
  await page.goto('/signup')
  await expect(page.getByRole('button', { name: 'Open bag, 0 items', exact: true })).toBeVisible()
  await page.getByLabel('Full name', { exact: true }).fill('New Customer')
  await page.getByLabel('Email', { exact: true }).fill('new-customer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('a-long-private-password')
  await page.getByLabel('Confirm password', { exact: true }).fill('a-long-private-password')
  const submit = page.getByRole('button', {
    name: 'Create account',
    exact: true,
  })
  await submit.click()
  await expect(page.getByRole('alert')).toHaveText('Too many signup attempts. Please wait.')
  await expect(submit).toBeDisabled()
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue('new-customer@example.com')
  expect(submissions).toBe(1)
  await page.clock.fastForward(2000)
  await expect(submit).toBeEnabled()
  expect(submissions).toBe(1)
  await submit.click()
  await expect(page).toHaveURL(/\/account$/)
  expect(submissions).toBe(2)
})

test('homepage omits empty product sections', async ({ page }) => {
  await page.route('**/api/v1/discovery/new-arrivals', (route) =>
    route.fulfill({
      json: {
        data: [],
        metadata: pagination(0),
      },
    })
  )
  await page.route('**/api/v1/discovery/best-sellers', (route) =>
    route.fulfill({
      json: {
        data: [],
        metadata: pagination(0),
      },
    })
  )
  await page.route('**/api/v1/products?*onSale=true*', (route) =>
    route.fulfill({
      json: {
        data: [],
        metadata: pagination(0),
      },
    })
  )
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'No products yet' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Deals', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'New arrivals', exact: true })).toHaveCount(0)
})

test('collection listings use a collection-scoped product query', async ({ page }) => {
  const listings = page.waitForRequest((request) => {
    const url = new URL(request.url())
    return (
      url.pathname === '/api/v1/products' &&
      url.searchParams.get('collection') === 'the-everyday-edit'
    )
  })
  await page.goto('/collections/the-everyday-edit?sort=price-asc')
  expect(new URL((await listings).url()).searchParams.get('sort')).toBe('price_asc')
  await expect(page.getByRole('heading', { name: 'The everyday edit', exact: true })).toBeVisible()
})

test('search suggests matching products and offers alternatives for an unmatched query', async ({
  page,
}) => {
  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Search products' })
  const suggestions = page.locator('#site-search-suggestions')
  await search.fill('stoneware')
  const match = suggestions.getByRole('link', { name: 'Everyday stoneware mug' })
  await expect(match).toBeVisible()
  await search.press('ArrowDown')
  await expect(match).toBeFocused()
  await match.press('Escape')
  await expect(search).toBeFocused()
  await expect(suggestions).toHaveCount(0)

  await search.fill('everyday stoneware')
  await match.click()
  await expect(page).toHaveURL(/\/search\?q=Everyday\+stoneware\+mug$/)
  const listedProduct = page
    .getByRole('main')
    .getByRole('link', { name: 'Everyday stoneware mug', exact: true })
  await expect(listedProduct).toBeVisible()
  await listedProduct.click()
  await expect(page).toHaveURL(/\/products\/everyday-stoneware-mug$/)

  await search.fill('no-matching-product')
  await expect(suggestions.getByText('No matches. You might also like:')).toBeVisible()
  await expect(suggestions.getByRole('link', { name: 'Everyday stoneware mug' })).toBeVisible()
  await search.press('Enter')
  await expect(page.getByRole('heading', { name: 'No finds just yet' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Other products' })).toBeVisible()
})

test('category pages keep product photos and spacing compact', async ({ page }) => {
  await page.goto('/categories/home-living')
  const heading = page.getByRole('heading', { name: 'Home & living', exact: true })
  const photo = page.getByRole('img', { name: 'Sand mug', exact: true }).first()
  await expect(photo).toBeVisible()
  await expect(photo).toHaveCSS('object-fit', 'contain')
  await expect(heading.locator('..')).toHaveCSS('padding-bottom', '16px')
  const bounds = await photo.boundingBox()
  const sort = await page.getByLabel('Sort products').boundingBox()
  expect(bounds?.height).toBeLessThanOrEqual(200)
  expect((bounds?.y ?? Infinity) - ((sort?.y ?? 0) + (sort?.height ?? 0))).toBeLessThan(60)
})

test('product cards and details show the current price, regular price, and percentage', async ({
  page,
}) => {
  const saleProduct = {
    ...product,
    variants: [{ ...product.variants[0], price: '200000', currentPrice: '180000' }],
  }
  await page.route('**/api/v1/products?*', (route) =>
    route.fulfill({ json: { data: [saleProduct], metadata: pagination(1) } })
  )
  await page.route('**/api/v1/products/everyday-stoneware-mug', (route) =>
    route.fulfill({ json: { data: { product: saleProduct } } })
  )
  await page.goto('/shop')
  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: product.name }) })
  await expect(card.getByText(product.summary!)).toBeVisible()
  await expect(card.getByText('10% off')).toBeVisible()
  await expect(card.getByText('৳1,800', { exact: true })).toBeVisible()
  await expect(card.locator('del')).toContainText('৳2,000')
  await card.getByRole('button', { name: 'Add to cart', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Your shopping bag' })).toBeVisible()
  await page.goto(slug)
  const detailPrice = page.locator('.price')
  await expect(detailPrice.getByText('10% off')).toBeVisible()
  await expect(detailPrice.getByText('৳1,800', { exact: true })).toBeVisible()
  await expect(detailPrice.locator('del')).toContainText('৳2,000')
})

test('homepage rotates six slides and supports selecting a slide', async ({ page }) => {
  const slides = Array.from({ length: 6 }, (_, i) => ({
    slot: i + 1,
    title: `Featured collection ${i + 1}`,
    linkUrl: '/shop',
    imageUrl: '/images/hero.webp',
  }))
  await page.route('**/api/v1/homepage/hero', (route) =>
    route.fulfill({ json: { data: { slides } } })
  )
  await page.clock.install()
  await page.goto('/')
  const hero = page.getByRole('region', { name: 'Featured shopping' })
  await expect(hero.getByRole('heading', { name: 'Featured collection 1' })).toBeVisible()
  await page.clock.fastForward(4500)
  await expect(hero.getByRole('heading', { name: 'Featured collection 2' })).toBeVisible()
  await expect(hero.getByRole('button')).toHaveCount(6)
  await page.clock.runFor(20000)
  await expect(hero.getByRole('heading', { name: 'Featured collection 1' })).toBeVisible()
  await hero.getByRole('button', { name: 'Show slide 6' }).click()
  await expect(hero.getByRole('heading', { name: 'Featured collection 6' })).toBeVisible()
})

test('homepage category cards show their matching images on the right', async ({ page }) => {
  const categories = [
    { name: 'Electronics', slug: 'electronics', image: 'headphones' },
    { name: 'Home & Living', slug: 'home-living', image: 'lamp' },
    { name: 'Accessories', slug: 'accessories', image: 'tote' },
  ]
  await page.route('**/api/v1/categories*', (route) =>
    route.fulfill({
      json: {
        data: categories.map(({ name, slug }, index) => ({
          ...category,
          name,
          slug,
          id: index + 1,
          description: '',
        })),
        metadata: pagination(categories.length),
      },
    })
  )
  await page.goto('/')
  const section = page.getByRole('heading', { name: 'Shop by category' }).locator('../..')
  await expect(section.getByRole('link', { name: 'Home & Living' })).toHaveCount(0)
  await expect(section.locator('.link-grid')).toHaveCSS('row-gap', '16px')
  for (const { name, image } of categories.filter(({ slug }) => slug !== 'home-living')) {
    const card = page.getByRole('link', { name, exact: true }).filter({ has: page.locator('img') })
    const thumbnail = card.locator('img')
    await expect(thumbnail).toHaveAttribute('src', `/images/${image}.webp`)
    await thumbnail.scrollIntoViewIfNeeded()
    await expect
      .poll(() => thumbnail.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
    const titleBox = await card.getByRole('heading').boundingBox()
    const imageBox = await thumbnail.boundingBox()
    expect(imageBox!.x).toBeGreaterThanOrEqual(titleBox!.x + titleBox!.width)
  }
})

test('minus removes the final item from the bag', async ({ page }) => {
  await addMug(page)
  await page.goto('/cart')
  await expect(page.getByText('Clear bag', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove Everyday stoneware mug from bag' }).click()
  await expect(page.getByText('Your shopping bag is empty.')).toBeVisible()
})

test('rapid bag quantity clicks update immediately and persist in order', async ({ page }) => {
  await addMug(page)
  await page.goto('/cart')
  const quantity = page.getByRole('spinbutton', { name: 'Everyday stoneware mug quantity' })
  const increase = page.getByRole('button', { name: 'Increase Everyday stoneware mug quantity' })
  await expect(quantity).toHaveValue('1')
  await increase.scrollIntoViewIfNeeded()
  const initialTop = (await quantity.boundingBox())?.y
  const quantities: number[] = []
  let release!: () => void
  const hold = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/v1/cart/items/*', async (route) => {
    if (route.request().method() === 'PATCH') {
      quantities.push(route.request().postDataJSON().quantity)
      if (quantities.length === 1) await hold
    }
    await route.continue()
  })
  try {
    await increase.click()
    await expect.poll(() => quantities).toEqual([2])
    await expect(quantity).toHaveValue('2')
    await increase.click()
    await expect(quantity).toHaveValue('3')
    await expect(increase).toBeDisabled()
    expect((await quantity.boundingBox())?.y).toBe(initialTop)
    expect(quantities).toEqual([2])
  } finally {
    release()
  }
  await expect.poll(() => quantities).toEqual([2, 3])
  await expect(page.getByRole('button', { name: 'Open bag, 3 items' })).toBeVisible()
  await page.reload()
  await expect(quantity).toHaveValue('3')
})

test('signed-in checkout prefills profile contacts and uses a written delivery address', async ({
  page,
}) => {
  await login(page)
  await addMug(page)
  await page.goto('/checkout')
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('Sample Customer')
  await expect(page.getByLabel('Mobile number', { exact: true })).toHaveValue('+8801712345678')
  await expect(page.getByLabel('Email address (optional)')).toHaveValue('customer@example.com')
  await expect(page.getByRole('combobox', { name: 'Delivery area', exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Full delivery address')).toHaveJSProperty('tagName', 'TEXTAREA')
  await page.getByRole('button', { name: 'Add another phone number' }).click()
  await page.getByLabel('Alternate mobile number (optional)').fill('01712 345678')
  await page.getByLabel('Full delivery address').fill('House 12, Road 3, Dhaka')
  const division = page.getByRole('combobox', { name: 'Division', exact: true })
  const district = page.getByRole('combobox', { name: 'District', exact: true })
  const thana = page.getByRole('combobox', { name: 'Thana / Upazila', exact: true })
  await expect(district).toBeDisabled()
  await expect(thana).toBeDisabled()
  await division.selectOption('21')
  await district.selectOption('22')
  await thana.selectOption('10')
  await district.selectOption('23')
  await expect(thana).toHaveValue('')
  await expect(thana.getByRole('option', { name: 'Dhanmondi' })).toHaveCount(0)
  await district.selectOption('22')
  await thana.selectOption('10')
  await page.getByRole('button', { name: 'Review order' }).click()
  await expect(page.getByText('Use a different phone number.')).toBeVisible()
  await page.getByLabel('Alternate mobile number (optional)').fill('01812 345678')
  await page.getByRole('button', { name: 'Review order' }).click()
  await expect(page.getByText('Alternate phone: +8801812345678')).toBeVisible()
  await expect(page.getByText('Total due on delivery: ৳750')).toBeVisible()
})

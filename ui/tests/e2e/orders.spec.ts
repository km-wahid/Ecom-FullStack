import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import type { AdminOrderDetail, OrderDetail } from '../../src/lib/api/contracts'
import { owner } from '../helpers/access-data'
import { pagination } from '../helpers/api-data'

const publicId = '79b22c81-10e9-436a-8037-486a15e62488'
const orderNo = 'ORDER79B22C8110E9436A8037486A15E62488'
const placedAt = '2026-12-06T11:00:00Z'
const pending: OrderDetail = {
  publicId,
  orderNo,
  currency: 'BDT',
  subtotal: '20000',
  discount: '0',
  deliveryFee: '6000',
  tax: '0',
  total: '26000',
  status: 'pending_confirmation',
  paymentStatus: 'unpaid',
  reservationExpiresAt: null,
  placedAt,
  confirmedAt: null,
  cancelledAt: null,
  contact: { name: 'Order Customer', phone: '+8801712345678' },
  shipping: {
    areaId: 10,
    addressLine: 'House 12, Road 3',
    district: 'Dhaka',
    areaPath: [{ id: 10, name: 'Dhanmondi' }],
  },
  delivery: { zoneId: 1, name: 'Dhaka', minDays: 1, maxDays: 3, fee: '6000' },
  items: [
    {
      id: 1,
      productId: 1,
      variantId: 1,
      productName: 'Stoneware mug',
      sku: 'MUG',
      options: [],
      unitPrice: '10000',
      quantity: 2,
      discount: '0',
      tax: '0',
      taxDetails: { rateBps: 0, inclusive: false, includedTax: '0', name: null },
      lineTotal: '20000',
    },
  ],
  history: [{ fromStatus: null, toStatus: 'pending_confirmation', createdAt: placedAt }],
}

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: 'test-session', value: randomUUID(), url: 'http://127.0.0.1:3011' },
  ])
})

test('tracking requires sign-in and both the order reference and phone', async ({ page }) => {
  let order = structuredClone(pending)
  await page.route('**/api/v1/account/orders/track', (route) => {
    const body = route.request().postDataJSON()
    expect(body.orderId).toBe(orderNo)
    if (body.phone !== '01712 345678')
      return route.fulfill({
        status: 404,
        json: { error: { code: 'ORDER_NOT_FOUND', message: 'Order not found' } },
      })
    return route.fulfill({ json: { data: { order } } })
  })
  await page.route('**/api/v1/orders/' + publicId, (route) =>
    route.fulfill({ json: { data: { order } } })
  )
  await page.goto('/track-order')
  await expect(page.getByLabel('Order ID (TXID)')).toHaveCount(0)
  await page.getByRole('link', { name: 'Sign in to track your order' }).click()
  await page.getByLabel('Email', { exact: true }).fill('customer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('private-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/track-order$/)
  await page.getByLabel('Order ID (TXID)').fill(orderNo)
  await page.getByLabel('Order phone number').fill('01812 345678')
  await page.getByRole('button', { name: 'Track order', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Order not found')
  await page.getByLabel('Order phone number').fill('01712 345678')
  await page.getByRole('button', { name: 'Track order', exact: true }).click()
  await expect(page.getByRole('heading', { name: orderNo })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancel order' })).toBeVisible()
  order = { ...order, status: 'confirmed' }
  await page.getByRole('button', { name: 'Refresh status' }).click()
  await expect(page.getByRole('button', { name: 'Cancel order' })).toHaveCount(0)
  const timeline = page.getByRole('list', { name: 'Order delivery progress' })
  await expect(timeline.locator('[aria-current="step"]')).toContainText('Confirmed')
  await expect(timeline.getByText('Completed', { exact: true })).toBeVisible()
  await expect(timeline.getByText('Upcoming', { exact: true })).toHaveCount(2)
})

test('order history links open the order with a quiet underlined reference', async ({ page }) => {
  await page.route('**/api/v1/account/orders?*', (route) =>
    route.fulfill({ json: { data: [pending], metadata: pagination(1) } })
  )
  await page.route('**/api/v1/orders/' + publicId, (route) =>
    route.fulfill({ json: { data: { order: pending } } })
  )
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill('customer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('private-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/account$/)
  await page.goto('/account/orders')
  const reference = page.getByRole('link', { name: orderNo })
  await expect(reference).toHaveCSS('text-decoration-line', 'underline')
  await expect(reference).toHaveCSS('color', 'rgb(15, 23, 42)')
  await reference.click()
  await expect(page.getByRole('heading', { name: orderNo })).toBeVisible()
  const shop = page.getByRole('link', { name: 'Continue shopping', exact: true })
  await expect(shop.locator('svg')).toBeVisible()
  await expect(page.getByRole('link', { name: /^(Track another order|Your orders)$/ })).toHaveCount(
    0
  )
  expect(
    await shop.evaluate((link) =>
      Math.abs(
        link.getBoundingClientRect().right - link.parentElement!.getBoundingClientRect().right
      )
    )
  ).toBeLessThan(2)
  await shop.click()
  await expect(page).toHaveURL(/\/shop$/)
})

test('authorized staff can filter orders and move them through the status dropdown', async ({
  page,
}) => {
  let order: AdminOrderDetail = {
    ...pending,
    id: 23,
    userId: null,
    updatedAt: placedAt,
    paymentResolutionRequired: false,
    history: [
      {
        id: '1',
        fromStatus: null,
        toStatus: 'pending_confirmation',
        createdAt: placedAt,
        note: null,
        actorType: 'system',
        actorAdminId: null,
        actorUserId: null,
        systemAction: 'guest_checkout',
      },
    ],
  }
  await page.route('**/api/v1/admin/account/profile', (route) =>
    route.fulfill({
      json: { data: { admin: { ...owner, permissions: [...owner.permissions, 'order.manage'] } } },
    })
  )
  await page.route('**/api/v1/admin/orders?*', (route) =>
    route.fulfill({ json: { data: [order], metadata: pagination(1) } })
  )
  await page.route('**/api/v1/admin/orders/23', (route) =>
    route.fulfill({ json: { data: { order } } })
  )
  await page.route('**/api/v1/admin/orders/23/status', (route) => {
    const { status } = route.request().postDataJSON()
    const next = status === 'shipping' ? 'shipped' : status
    order = {
      ...order,
      status: next,
      history: [
        ...order.history,
        {
          id: String(order.history.length + 1),
          fromStatus: order.status,
          toStatus: next,
          createdAt: placedAt,
          note: null,
          actorType: 'admin',
          actorAdminId: 1,
          actorUserId: null,
          systemAction: null,
        },
      ],
    }
    return route.fulfill({ json: { data: { order } } })
  })
  await page.goto('/admin/orders')
  await expect(page.getByRole('heading', { name: 'Order management' })).toBeVisible()
  await page.getByLabel('Order ID, customer or phone').fill('Order Customer')
  await page.getByLabel('From date').fill('2026-12-01')
  const query = page.waitForRequest((request) => request.url().includes('q=Order+Customer'))
  await page.getByRole('button', { name: 'Search orders' }).click()
  expect(new URL((await query).url()).searchParams.get('from')).toBe('2026-12-01')
  await page.getByRole('link', { name: orderNo }).click()
  await expect(page.getByText('House 12, Road 3')).toBeVisible()
  for (const next of ['confirmed', 'shipping', 'delivered']) {
    await page.getByLabel('Update order status').selectOption(next)
    await page.getByRole('button', { name: 'Save status' }).click()
    await expect(page.getByText('Order status updated.')).toBeVisible()
  }
  await expect(page.getByLabel('Update order status')).toHaveCount(0)
  await expect(page.getByText('Delivered', { exact: true })).toHaveCount(2)
})

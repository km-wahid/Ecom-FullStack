import { test } from '@japa/runner'
import { heroSlides } from '#modules/homepage/hero_transformer'
import { heroUpdateValidator } from '#validators/homepage'

test('hero fills six ordered slots and validates staff edits', async ({ assert }) => {
  const slides = heroSlides([])
  assert.deepEqual(
    slides.map((slide) => slide.slot),
    [1, 2, 3, 4, 5, 6]
  )
  const valid = { params: { slot: 6 }, title: 'New arrivals', linkUrl: '/shop?sort=newest' }
  const validated = await heroUpdateValidator.validate(valid)
  assert.equal(validated.linkUrl, valid.linkUrl)
  for (const linkUrl of ['//example.com', '/\\example.com', 'javascript:alert(1)'])
    await assert.rejects(() => heroUpdateValidator.validate({ ...valid, linkUrl }))
  await assert.rejects(() => heroUpdateValidator.validate({ ...valid, params: { slot: 7 } }))
})

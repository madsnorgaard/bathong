import { test, expect, type Page } from '@playwright/test'
import { gotoHydrated } from './helpers/account'

/**
 * UX verification against the direction doc's explicit rules:
 * mobile at 360px is the majority case (W7), hit targets never below 44px,
 * focus is a 3px jacaranda outline never removed, reduced motion stops the
 * every loop, the lead is shown whole on a phone, no horizontal
 * scroll, and the page still reads without JavaScript (the data-budget
 * visitor's worst case).
 */

const MOBILE = { width: 360, height: 740 }

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, 'page must not scroll horizontally').toBeLessThanOrEqual(0)
}

test.describe('mobile, the majority case', () => {
  test.use({ viewport: MOBILE })

  test('home: no horizontal scroll, lead shown whole, programme chapter directly under the lead', async ({ page }) => {
    await gotoHydrated(page, '/')
    await noHorizontalScroll(page)

    const lead = page.locator('.lead-frame .print')
    const box = await lead.boundingBox()
    expect(box).not.toBeNull()
    // never a crop: the print takes the shape of the file it shows
    const file = await lead.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      return img.naturalWidth / img.naturalHeight
    })
    expect(box!.width / box!.height, 'the lead keeps the ratio it was shot in').toBeCloseTo(file, 1)

    // the walk chapter follows the lead before anything else
    const leadY = box!.y
    const walkBox = await page.locator('.event').boundingBox()
    expect(walkBox!.y).toBeGreaterThan(leadY)
  })

  test('sheet menu: opens, traps focus, closes on Escape, targets are 44px', async ({ page }) => {
    await gotoHydrated(page, '/')
    const toggle = page.getByRole('button', { name: /menu/i })
    const toggleBox = await toggle.boundingBox()
    expect(toggleBox!.width, 'menu toggle hit target').toBeGreaterThanOrEqual(44)
    expect(toggleBox!.height, 'menu toggle hit target').toBeGreaterThanOrEqual(44)

    await toggle.click()
    const sheet = page.getByRole('dialog', { name: 'Menu' })
    await expect(sheet).toBeVisible()

    // the same seven as the desktop bar, the roster among them
    await expect(sheet.locator('nav[aria-label="Main"] a')).toHaveText([
      'Stories',
      'Walks',
      'Workshops',
      'Photocalls',
      'Photographers',
      'Archive',
      'About',
    ])

    for (const link of await sheet.getByRole('link').all()) {
      const b = await link.boundingBox()
      expect(b!.height, 'sheet link hit target').toBeGreaterThanOrEqual(44)
    }

    // focus is trapped inside the sheet
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab')
    const focusInSheet = await page.evaluate(() =>
      Boolean(document.getElementById('sheet-menu')?.contains(document.activeElement)),
    )
    expect(focusInSheet, 'tab must stay inside the open sheet').toBe(true)

    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
  })

  test('portrait: the whole menu fits the viewport, sign in included, no scroll', async ({ page }) => {
    // A short portrait phone: the sheet's fluid rhythm must fit every link
    // and the pinned Join / Sign in row without scrolling.
    await page.setViewportSize({ width: 360, height: 640 })
    await gotoHydrated(page, '/')
    await page.getByRole('button', { name: /menu/i }).click()
    const sheet = page.getByRole('dialog', { name: 'Menu' })
    await expect(sheet).toBeVisible()

    const signIn = sheet.getByRole('link', { name: /Sign in|Account/ })
    const joinBtn = sheet.getByRole('link', { name: /Join/ })
    for (const target of [signIn, joinBtn]) {
      const b = await target.boundingBox()
      expect(b, 'action must render').toBeTruthy()
      expect(b!.y + b!.height, 'action must sit inside the viewport').toBeLessThanOrEqual(640)
    }
    // and the sheet itself needs no scrolling to show everything
    const needsScroll = await sheet.evaluate((el) => el.scrollHeight > el.clientHeight + 1)
    expect(needsScroll, 'the sheet fits without scrolling').toBe(false)

    // the page behind is locked while the sheet is open
    const locked = await page.evaluate(() => document.documentElement.style.overflow === 'hidden')
    expect(locked, 'page scroll locked behind the sheet').toBe(true)
    await page.keyboard.press('Escape')
    const unlocked = await page.evaluate(() => document.documentElement.style.overflow !== 'hidden')
    expect(unlocked, 'page scroll restored on close').toBe(true)
  })

  test('walks: the RSVP form is usable with 44px targets and readable states', async ({ page }) => {
    await gotoHydrated(page, '/walks')
    await noHorizontalScroll(page)

    // the honeypot is intentionally not a user control; everything else must hit 44px
    const controls = page.locator(
      '#rsvp input:visible:not([name="website"]), #rsvp textarea:visible, #rsvp button:visible',
    )
    for (const field of await controls.all()) {
      const b = await field.boundingBox()
      expect(b!.height, 'form control hit target').toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('keyboard and focus', () => {
  test('focus is a visible jacaranda outline, never removed', async ({ page }) => {
    await gotoHydrated(page, '/')
    await page.keyboard.press('Tab')
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      const s = getComputedStyle(el)
      return { width: s.outlineWidth, color: s.outlineColor, style: s.outlineStyle }
    })
    expect(outline.style).not.toBe('none')
    expect(outline.width).toBe('3px')
    // --focus-ring: jacaranda #7B5CD6
    expect(outline.color).toBe('rgb(123, 92, 214)')
  })

  test('the walks CTA anchor lands on the form', async ({ page }) => {
    await gotoHydrated(page, '/walks')
    await page.getByRole('link', { name: /Reserve a place/ }).first().click()
    await expect(page).toHaveURL(/#rsvp/)
    await expect(page.locator('#rsvp')).toBeInViewport()
  })
})

test.describe('reduced motion', () => {
  test('nothing loops and nothing waits for a scroll to appear', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await gotoHydrated(page, '/')
    const emulated = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    expect(emulated, 'reduced-motion emulation must be active').toBe(true)
    const looping = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity).length,
    )
    expect(looping, 'no animation may loop').toBe(0)
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('main section')].filter((el) => getComputedStyle(el).opacity === '0').length,
    )
    expect(hidden, 'no section may wait for a scroll').toBe(0)
  })
})

test.describe('the data-budget worst case', () => {
  test.use({ javaScriptEnabled: false })

  test('the page reads without JavaScript', async ({ page }) => {
    await page.goto('/walks')
    await expect(page.getByText(/№ \d{3}/).first()).toBeVisible()
    await expect(page.getByText(/Church Square/).first()).toBeVisible()
    // reveal sections must be visible in plain SSR HTML (no .reveal class server-side)
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('section')].filter((el) => getComputedStyle(el).opacity === '0').length,
    )
    expect(hidden, 'content must not depend on JS to appear').toBe(0)
  })
})

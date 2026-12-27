import { test, expect, type Page } from '@playwright/test'
import { gotoHydrated } from './helpers/account'
import { firstViewSettled } from './helpers/images'

/**
 * Phase 1 smoke suite against the seeded local stack (SEED_DEMO=true):
 * SSR rendering, share meta invariants, credits, the RSVP flow, and the
 * homepage transfer budget. See playwright.config.ts for boot expectations.
 */

async function expectShareMeta(page: Page) {
  const ogImages = page.locator('meta[property="og:image"]')
  await expect(ogImages).toHaveCount(1)
  const content = await ogImages.getAttribute('content')
  expect(content).toMatch(/^https:\/\//)
  expect(content).toMatch(/\.jpg/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  )
}

test.describe('home', () => {
  test('renders SSR with one absolute og:image and the programme chapter', async ({ page }) => {
    await page.goto('/')
    await expectShareMeta(page)
    await expect(page.locator('.event')).toBeVisible()
    // the soonest event leads the programme. Seed dates decide: the demo
    // workshop (+10d) beats the demo walk (+14d), so the plate is the
    // workshop and the walk gets the one ruled line beneath. If the seed
    // dates ever change, this assertion follows the data, not the code.
    await expect(page.locator('.event .b-kicker')).toContainText('Next workshop')
    await expect(page.locator('.event-title')).toHaveText('Demo: the next workshop')
    const also = page.locator('.programme-also')
    await expect(also).toBeVisible()
    await expect(also).toContainText('Demo: the next loop')
    await expect(also.locator('.num')).toHaveText(/№ \d{3}/)
    await expect(also.locator('a')).toHaveAttribute('href', /^\/walks\/demo-next-walk/)
    // the open call is the page's one signal plate
    const signal = page.locator('.call-signal')
    await expect(signal).toBeVisible()
    await expect(signal).toContainText('Demo: open call')
    await expect(signal).toContainText(/Closes /)
    await expect(signal.getByRole('link', { name: /Submit/ })).toHaveAttribute('href', '/photocalls')
    // the record: latest albums, with the door to all of them
    expect(await page.locator('.albums-grid .card').count()).toBeGreaterThan(0)
    await expect(page.getByRole('link', { name: /All albums/ })).toHaveAttribute('href', '/albums')
    // the seeded price, from the membership global, not a literal in the page
    await expect(page.getByText(/R 250 to join/).first()).toBeVisible()
  })

  test('every feed frame carries a credit', async ({ page }) => {
    await page.goto('/')
    const frames = page.locator('.feed .b-frame, .albums-grid .b-frame')
    const count = await frames.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      await expect(frames.nth(i).locator('.b-credit')).toHaveText(/.+/)
    }
  })

  test('every rendered image is served through ipx', async ({ page }) => {
    // Regression guard: when the ipx domain allowlist/alias breaks,
    // @nuxt/image silently falls back to full-res originals. Relative
    // /api/media srcs make that structurally impossible - but only if
    // every surface actually rides /_ipx/. One page slipping past this
    // (the workshops partner logo, 2026-09-10) is why it crawls the whole
    // programme now, and why raw /api/media anchors fail it too: that
    // path does not exist on this origin.
    const imageUrls: string[] = []
    for (const path of ['/', '/walks', '/workshops', '/workshops/demo-past-workshop']) {
      await page.goto(path)
      const urls = await page.$$eval('img[src], picture source[srcset], a[href]', (els) =>
        els.flatMap((el) => [
          el.getAttribute('src') ?? '',
          el.getAttribute('srcset') ?? '',
          el.getAttribute('href') ?? '',
        ]),
      )
      imageUrls.push(...urls.filter((u) => u.includes('/api/media/') || u.includes('/_ipx/')))
    }
    expect(imageUrls.length).toBeGreaterThan(0)
    for (const u of imageUrls) {
      expect(u).toMatch(/\/_ipx\//)
      // The source inside the ipx path must be RELATIVE: an absolute URL
      // bypasses the server-side alias and ipx fetches the public host,
      // which is unreachable from inside the container (took the site down
      // twice). CI allowlists localhost so absolute srcs "work" here - this
      // assertion is what actually guards production.
      expect(u).not.toMatch(/\/_ipx\/[^ ]*https?:\/\//)
    }
  })

  test('first view stays under the 1 MB budget', async ({ page }) => {
    let transferred = 0
    const responses: { url: string; bytes: number }[] = []
    page.on('response', async (response) => {
      const headers = response.headers()
      const length = Number(headers['content-length'] ?? 0)
      transferred += length
      if (length > 0) responses.push({ url: response.url(), bytes: length })
    })
    // This one does need the photographs: the budget is their bytes. It
    // waits for the first view to settle, not for the network to go quiet,
    // so an encode that fails in CI is counted as what it sent and the test
    // does not hang on it.
    await gotoHydrated(page, '/')
    await firstViewSettled(page)
    // On failure, name the weight: the ten heaviest responses.
    const breakdown = responses
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 10)
      .map((r) => `${Math.round(r.bytes / 1024)}KB ${r.url.slice(0, 120)}`)
      .join('\n')
    // 1 MB plus the ~5 KB the Nuxt 4 runtime added to every page's script;
    // the photographs are still what the gate is for.
    expect(transferred, `heaviest responses:\n${breakdown}`).toBeLessThan(1_050_000)
  })
})

test.describe('walks', () => {
  test('shows the next walk and accepts an RSVP', async ({ page }) => {
    // hydrated: typing before Vue takes the form over is lost
    await gotoHydrated(page, '/walks')
    await expectShareMeta(page)
    await expect(page.getByText(/№ \d{3}/).first()).toBeVisible()

    await page.getByLabel(/^Name/).fill('Playwright Visitor')
    await page.getByLabel(/^Email/).fill(`pw-${Date.now()}@example.org`)
    await page.getByRole('button', { name: /Reserve a place/ }).click()
    await expect(page.getByText(/on the list|waitlist/)).toBeVisible()
  })

  test('rejects a duplicate RSVP with a readable error', async ({ page }) => {
    const email = `pw-dup-${Date.now()}@example.org`
    for (const _ of [1, 2]) {
      await gotoHydrated(page, '/walks')
      await page.getByLabel(/^Name/).fill('Playwright Dup')
      await page.getByLabel(/^Email/).fill(email)
      await page.getByRole('button', { name: /Reserve a place/ }).click()
      await page.waitForTimeout(500)
    }
    await expect(page.getByText(/already has a place/)).toBeVisible()
  })
})

test.describe('about', () => {
  test('renders the word, the directors and the door to membership', async ({ page }) => {
    await page.goto('/about')
    await expectShareMeta(page)
    await expect(page.getByText('ba·thong')).toBeVisible()
    await expect(page.getByText('Emmanuel Munano')).toBeVisible()
    await expect(page.getByText('Mads Nørgaard')).toBeVisible()
    await expect(page.getByText(/Anyone can join/)).toBeVisible()
    await expect(page.locator('main').getByRole('link', { name: 'How membership works' })).toHaveAttribute('href', '/join')
    await expect(page.getByText(/keep their copyright/i).first()).toBeVisible()
  })
})

test.describe('join', () => {
  test('says what a member gets and pays before it asks for an account', async ({ page }) => {
    await page.goto('/join')
    await expectShareMeta(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Join.')
    const fee = page.locator('.fee')
    await expect(fee).toContainText('R 250')
    await expect(fee).toContainText('R 100')
    await expect(fee).toContainText('R 1000')
    // the first year, added up: 250 + 1000, and 250 + 12 x 100
    await expect(fee.locator('.first-year')).toContainText('R 1250')
    await expect(fee.locator('.first-year')).toContainText('R 1450')
    await expect(fee.locator('.note')).toContainText(/monthly or annual membership/)
    await expect(page.getByText(/Anyone can join/)).toBeVisible()
    await expect(page.locator('.steps li')).toHaveCount(4)
    await expect(page.locator('main').getByRole('link', { name: 'Make a free account' }).first()).toHaveAttribute(
      'href',
      '/account/sign-up',
    )
    await expect(page.locator('.open-door')).toContainText(/write to us anyway/)
  })
})

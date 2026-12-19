import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const routes = [
  '/',
  '/projects/',
  '/projects/switchyard/',
  '/projects/roundset/',
  '/arcade/',
  '/forge/',
]
test('pages load without overflow or broken resources', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  for (const path of routes) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('h1')).toBeVisible()
    for (const width of [320, 375, 600, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 840 })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
        .toBe(0)
    }
  }
  expect(errors).toEqual([])
})
test('automated accessibility checks', async ({ page }) => {
  for (const path of routes) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    const report = await new AxeBuilder({ page }).analyze()
    expect
      .soft(
        report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        path,
      )
      .toEqual([])
  }
})
test('scene controls, sound and keyboard navigation', async ({ page, isMobile }) => {
  await page.goto('/')
  await expect(page.locator('[data-scene=aurora]')).toHaveAttribute('aria-pressed', 'true')
  for (const name of ['snow', 'sunset', 'aurora', 'sunset']) {
    await page.click('[data-scene=' + name + ']')
    await expect(page.locator('body')).toHaveAttribute('data-world', name)
  }
  await expect(page.locator('.scene img')).toHaveCount(1)
  await page.click('#sound')
  await expect(page.locator('#sound')).toHaveAccessibleName('Sound on')
  await page.click('#sound')
  await page.reload()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'sunset')
  if (isMobile) {
    await page.click('.menu')
    await expect(page.locator('nav')).toBeVisible()
    await page.click('[data-nav=about]')
    await expect(page.locator('nav')).toBeHidden()
  }
  await page.keyboard.press('Control+k')
  const search = page.getByRole('combobox')
  await search.fill('no such project')
  await expect(page.locator('.no-results')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.click('.jump')
  await search.fill('Rust')
  await search.press('Enter')
  await expect(page).toHaveURL(/projects\/#itehaas$/)
  await expect(page.locator('.destination h2')).toHaveText('Itehaas')
})
test('project map selection, deep link, list and cross-page navigation', async ({ page }) => {
  await page.goto('/projects/')
  for (const pin of await page.locator('.pin').all()) {
    await pin.click()
    await expect(page.locator('.destination h2')).toHaveText(await pin.locator('span').innerText())
  }
  await page.click('[aria-label="Next project"]')
  await expect(page.locator('.destination h2')).toHaveText('Switchyard')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.destination h2')).toHaveText('Roundset')
  await page.reload()
  await expect(page.locator('.destination h2')).toHaveText('Roundset')
  await page.click('[aria-controls="list"]')
  await expect(page.locator('.index-row')).toHaveCount(8)
  await page.click('[aria-label="Switchyard case study"]')
  await expect(page.locator('h1')).toHaveText('Switchyard.')
  await page.click('.next-story')
  await expect(page.locator('h1')).toHaveText('Roundset.')
  await page.click('.story-hero .inline-link')
  await expect(page.locator('.destination h2')).toHaveText('Roundset')
})
for (const key of ['switchyard', 'roundset']) {
  test(key + ' outcomes, pause and reset', async ({ page }) => {
    await page.goto('/')
    await page.click('[data-project=' + key + ']')
    await page.click('.story-actions .primary')
    await expect(page.locator('.walk-steps a')).toHaveCount(3)
    await expect(page.locator('.notes a')).toHaveCount(6)
    await page.locator('summary').nth(1).click()
    await expect(page.locator('.notes details').nth(1).locator('a').first()).toBeVisible()
    const start = page.locator('.dm-start')
    const state = page.locator('.dm-status strong')
    if (key === 'switchyard') {
      const timeline = page.locator('.dm-timeline input')
      await timeline.press('End')
      await expect(state).toHaveText('Confirmed')
      await timeline.press('Home')
      await expect(state).toHaveText('Ready')
    }
    if (key === 'roundset') {
      await page.locator('.dm-slider input').press('End')
      await expect(page.locator('.dm-slider b')).toHaveText('10s')
    }
    await start.click()
    await expect(start).toHaveText('Pause')
    await expect(state).not.toHaveText('Ready')
    await start.click()
    await expect(start).toHaveText('Resume')
    await start.click()
    await expect(state).toHaveText(key === 'switchyard' ? 'Confirmed' : 'Completed', { timeout: 9000 })
    await page.locator('.dm-choice button').last().click()
    await expect(state).toHaveText('Ready')
    await start.click()
    await expect(state).toHaveText(key === 'switchyard' ? 'Interrupted' : 'Expired', { timeout: 9000 })
    await page.click('.dm-reset')
    await expect(state).toHaveText('Ready')
  })
}
test('arcade input, pause, resume, high score and replay', async ({ page, isMobile }) => {
  await page.goto('/arcade/')
  const stage = page.locator('.kr-stage')
  await page.click('.kr-action')
  if (isMobile) await page.tap('.kr-jump')
  else await page.keyboard.press('Space')
  await page.click('.kr-pause')
  await expect(stage).toHaveAttribute('data-state', 'paused')
  await page.click('.kr-action')
  await expect(stage).toHaveAttribute('data-state', 'over', { timeout: 8500 })
  const best = await page.locator('.kr-best b').textContent()
  expect(Number(best)).toBeGreaterThan(0)
  await page.click('.kr-action')
  await expect(stage).toHaveAttribute('data-state', 'running')
  await page.click('.jump')
  await expect(stage).toHaveAttribute('data-state', 'paused')
  await page.reload()
  await expect(page.locator('.kr-best b')).toHaveText(best!)
})

test('contact and copy shortcut', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.keyboard.press('/')
  const input = page.getByRole('combobox')
  await input.fill('get in touch')
  await input.press('Enter')
  await expect(page).toHaveURL(/#contact$/)
  const address = page.locator('.email a')
  await expect(address).toBeInViewport()
  await expect(address).toHaveAttribute('href', 'mailto:' + (await address.textContent()))
  if (browserName === 'chromium') {
    await page.click('#copy')
    await expect(page.locator('.toast')).toHaveText('Email address copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await address.textContent())
  }
})

test('the compact phone layout keeps the hero controls in reach', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const name of ['aurora', 'sunset', 'snow']) {
    const button = page.locator('[data-scene=' + name + ']')
    await expect(button).toBeInViewport({ ratio: 1 })
    await button.click()
    await expect(page.locator('body')).toHaveAttribute('data-world', name)
    await expect
      .poll(() =>
        page.locator('.scene').evaluate((el) => getComputedStyle(el, '::after').backgroundImage),
      )
      .toContain('gradient')
  }
})

test.describe('static reading experience', () => {
  test.use({ javaScriptEnabled: false })
  test('project index and both case studies are readable without scripts', async ({ page }) => {
    await page.goto('/projects/')
    await expect(page.locator('.index-row')).toHaveCount(8)
    await expect(page.locator('.index-row').first()).toBeVisible()
    await expect(page.locator('.view-switch')).toBeHidden()
    await page.click('[aria-label="Switchyard case study"]')
    for (const project of ['Switchyard', 'Roundset']) {
      await expect(page.locator('h1')).toHaveText(project + '.')
      await expect(page.locator('.walk-steps a')).toHaveCount(3)
      await expect(page.locator('.notes details').first().locator('a').first()).toBeVisible()
      if (project === 'Switchyard') await page.click('.next-story')
    }
  })
})

test('Pixel Forge turns a homepage choice into a playable collectible', async ({ page }) => {
  await page.goto('/')
  await page.locator('.forge-invite').scrollIntoViewIfNeeded()
  const ghost = page.getByRole('button', { name: 'Ghost', exact: true })
  await ghost.click()
  await expect(ghost).toHaveAttribute('aria-pressed', 'true')
  await page.click('.forge-launch a')
  await expect(page.locator('h1')).toHaveText('Pixel Forge.')
  await expect(page.getByLabel('Load Ghost')).toHaveAttribute('aria-pressed', 'true')
  await page.click('[aria-label="Load Heart"]')
  await page.click('[aria-label="Fill"]')
  await page.click('[aria-label^="Lilac"]')
  const center = page.locator('.pad [role="gridcell"]').nth(103)
  await center.click()
  await expect(center).toHaveAttribute('data-color', '#ac7aff')
  await expect(page.locator('.source .marked')).toContainText('#ac7aff')
  await page.click('#play-sprite')
  await expect(page.locator('.kr-gems img')).toBeVisible()
  await page.click('.kr-action')
  await expect(page.locator('.kr-gems b')).not.toHaveText('0')
  await page.click('.kr-pause')
  await page.click('#edit-sprite')
  await expect(center).toHaveAttribute('data-color', '#ac7aff')
  await page.click('#play-sprite')
  await page.click('#use-gems')
  await expect(page.locator('.kr-gems svg')).toBeVisible()
})

test('Pixel Forge supports touch, keyboard, undo, mirror, CSS and PNG export', async ({
  page,
  isMobile,
  browserName,
  context,
}) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/forge/')
  const all = page.locator('.pad [role="gridcell"]')
  await expect(all).toHaveCount(256)
  await page.click('#clear')
  await expect(page.locator('#play-sprite')).not.toHaveAttribute('href', /.+/)
  await page.click('#mirror')
  if (isMobile) await all.first().tap()
  else await all.first().click()
  await expect(all.nth(15)).toHaveAttribute('data-color', '#ff526e')
  await page.click('#undo')
  await expect(all.nth(15)).toHaveAttribute('data-color', '')
  await page.click('#redo')
  await expect(all.nth(15)).toHaveAttribute('data-color', '#ff526e')
  await all.first().press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(all.nth(1)).toHaveAttribute('data-color', '#ff526e')
  await page.keyboard.press('Delete')
  await expect(all.nth(1)).toHaveAttribute('data-color', '')
  await page.reload()
  await expect(all.nth(15)).toHaveAttribute('data-color', '#ff526e')
  expect(
    await page.locator('.sprite').evaluate((el) => getComputedStyle(el, '::before').boxShadow),
  ).toContain('60px')
  if (browserName === 'chromium') {
    await page.click('#copy-css')
    await expect(page.locator('.toast')).toHaveText('CSS copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('60px 0 #ff526e')
    await page.locator('.source [data-cell="15"]').hover()
    await expect(all.nth(15)).toHaveClass(/marked/)
  }
  const download = page.waitForEvent('download')
  await page.click('#save-png')
  const png = await download
  expect(png.suggestedFilename()).toBe('sprite.png')
  expect(await png.failure()).toBeNull()
})

test('a quick drag paints a continuous line and undoes in one step', async ({ page }) => {
  await page.goto('/forge/')
  await page.click('#clear')
  const grid = page.locator('.pad')
  await grid.scrollIntoViewIfNeeded()
  const { x, y, width, height } = (await grid.boundingBox())!
  await page.mouse.move(x + width / 32, y + height / 32)
  await page.mouse.down()
  await page.mouse.move(x + (width * 31) / 32, y + (height * 31) / 32)
  await page.mouse.up()
  await expect(page.locator('.source [data-cell]')).toHaveCount(16)
  await page.keyboard.press('Control+z')
  await expect(page.locator('.source [data-cell]')).toHaveCount(0)
})

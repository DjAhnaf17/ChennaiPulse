import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', proxy: {} } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const base = process.argv[2] || server.resolvedUrls.local[0]
const dir = process.env.CP_SHOTS || 'dist/qa'
await mkdir(dir, { recursive: true })
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.on('pageerror', (e) => {
      console.log(e.message)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(0, 220))
      }
    })
    page.setDefaultTimeout(9000)
    if (server)
      await page.route('**/api/pilot', (route) =>
        route.fulfill({ path: 'public/pilot.json', contentType: 'application/json' }),
      )
    async function shot(name, selector) {
      if (selector)
        await page
          .locator(selector)
          .first()
          .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await page.waitForTimeout(400)
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        name + ' overflow',
      )
      await page.screenshot({ path: dir + '/' + width + '-' + name + '.png' })
    }
    await page.goto(base)
    await page.locator('.web canvas').waitFor()
    await page.waitForTimeout(900)
    await shot('hero')
    const perf = await page.evaluate(async () => {
      const start = performance.now()
      let frames = 0
      while (performance.now() - start < 1100) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        frames++
      }
      return Math.round((frames * 1000) / (performance.now() - start))
    })
    console.log('Headless Chrome animation frames per second', perf)
    await page.locator('.fleetToggle').click()
    await page.locator('.vehicleView canvas').waitFor()
    assert.equal(await page.locator('canvas').count(), 1)
    await shot('vehicles')
    await page.locator('.fleetToggle').click()
    await page.locator('.web canvas').waitFor()
    await page.keyboard.press('2')
    await page.keyboard.press('r')
    await shot('rain', '.copy article:nth-child(2)')
    await shot('spatial', '.copy article:nth-child(3)')
    await shot('pipeline', '.pipeline article:nth-child(4)')
    await shot('ops', '#ops')
    await page.evaluate(() => (location.hash = 'forecast'))
    await page.locator('.lab').waitFor()
    const value = () => page.locator('.total').innerText()
    const week = JSON.parse(await readFile('public/week.json', 'utf8'))
    const rides = (t, mode) =>
      week
        .slice(30 * t, 30 * t + 30)
        .filter((_, i) => i % 2 === mode)
        .reduce((s, r) => s + r[8], 0)
    const a = await value()
    assert(Math.abs(parseFloat(a) - rides(72, 0)) < 0.01)
    await page.keyboard.press('3')
    assert.notEqual(await value(), a)
    assert(Math.abs(parseFloat(await value()) - rides(72, 1)) < 0.01)
    await page.keyboard.press('ArrowRight')
    assert.match(await page.locator('h1').innerText(), /18:15/)
    await page.keyboard.press('Space')
    await page.getByText('Pause', { exact: true }).waitFor()
    await page.keyboard.press('Space')
    await page.getByText('Compare A − B').click()
    await shot('lab', '.labGrid')
    await shot('plot', '.plot')
    await page.locator('td button').first().click()
    await page.locator('aside[aria-label]').waitFor()
    assert(
      (await page.locator('aside[aria-label]').innerText()).includes(week[73 * 30 + 1][8].toFixed(2)),
    )
    await shot('drawer')
    await page.keyboard.press('Escape')
    await page.locator('aside[aria-label]').waitFor({ state: 'hidden' })
    for (const ext of ['CSV', 'Run JSON']) {
      const wait = page.waitForEvent('download')
      await page.getByText(ext, { exact: false }).first().click()
      const file = await wait
      const body = await readFile(await file.path(), 'utf8')
      if (ext === 'CSV') assert.equal(body.split('\n').length, 16)
      else {
        assert.equal(JSON.parse(body).f.mode, 2)
        assert.equal(JSON.parse(body).slot, 73)
      }
    }
    const canvas = page.locator('.web canvas')
    if (await canvas.count())
      await canvas.evaluate((c) =>
        c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
      )
    await page.locator('.flat').waitFor()
    await shot('flat', '.flat')
    await page.evaluate(() => (location.hash = 'research'))
    await page.locator('.paper').waitFor()
    await shot('research')
    await page.getByText('WAPE', { exact: true }).click()
    await shot('ablation', '.waterfall')
    await page.locator('.heat button').nth(12).click()
    await shot('heat', '.heat:nth-child(7)')
    await shot('diagnostics', '.charts')
    await page.getByText(/Add 1,000/).click()
    await page.getByText(/Invariant/).waitFor()
    await shot('audit', 'meter')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(base + '?flat=1#forecast')
    await page.locator('.flat').waitFor()
    assert.equal(await page.locator('canvas').count(), 0)
    await page.close()
    console.log(width, 'passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}

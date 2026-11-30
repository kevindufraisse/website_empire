import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, writeFile, appendFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'

const base = 'http://127.0.0.1:3100'
const out = 'artifacts/homepage'
await mkdir(out, { recursive: true })
const server = spawn('npm', ['run', 'dev', '--', '--hostname', '127.0.0.1', '--port', '3100'], {
  stdio: ['ignore', 'pipe', 'pipe'], detached: true,
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
})
for (const stream of [server.stdout, server.stderr]) stream.on('data', data => {
  process.stdout.write(data)
  appendFile(`${out}/server.log`, data).catch(() => {})
})
const report = []
const browsers = []
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function ready() {
  const deadline = Date.now() + 150000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Next server exited: ${server.exitCode}`)
    try { if ((await fetch(base)).ok) return } catch {}
    await delay(750)
  }
  throw new Error('Local homepage did not start')
}
async function at(page, t) {
  const root = t >= .28 && t <= .698 ? '[data-unified-formats]' : null
  if (root) {
    let raw
    if (t >= .628) raw = .62 + Math.min(.999, (t - .628) / .07) * .22
    else if (t >= .595) raw = .84 + (t - .595) / .033 * .16
    else {
      const a = [.305, .35, .415, .475, .535, .590], b = [0, .092, .184, .276, .368, .46]
      let i = a.findIndex((v, j) => j < a.length - 1 && t >= v && t < a[j + 1]); if (i < 0) i = t < a[0] ? 0 : 4
      raw = b[i] + (t - a[i]) / (a[i + 1] - a[i]) * (b[i + 1] - b[i])
    }
    await page.locator(root).evaluate((el, p) => scrollTo({ top: el.getBoundingClientRect().top + scrollY + Math.max(0, Math.min(1, p)) * (el.getBoundingClientRect().height - innerHeight), behavior: 'instant' }), raw)
  } else if (t < .28) {
    await page.locator('#formula-ideas').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
  } else {
    await page.locator('[data-story="distribution"]').evaluate((el, t) => scrollTo({ top: el.getBoundingClientRect().top + scrollY + (t - .768) / .432 * (el.getBoundingClientRect().height - innerHeight), behavior: 'instant' }), t)
  }
  await page.waitForTimeout(600)
}
async function inside(page, locator, label) {
  await locator.waitFor({ state: 'visible' })
  const box = await locator.boundingBox()
  const { width, height } = page.viewportSize()
  assert(box && box.width > 20 && box.height > 20, `${label}: missing or collapsed`)
  assert(box.x >= -2 && box.x + box.width <= width + 2, `${label}: horizontal overflow ${JSON.stringify(box)}`)
  assert(box.y >= 60 && box.y + box.height <= height + 2, `${label}: outside viewport ${JSON.stringify(box)}`)
  return box
}
async function screenshot(page, name) { await page.screenshot({ path: `${out}/${name}.png`, fullPage: false }) }
async function contextFor(browser, viewport, reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport, locale: 'fr-FR', reducedMotion })
  await context.route('**/*', route => {
    const url = route.request().url()
    if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue()
    return route.abort()
  })
  return context
}
async function open(page) {
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.locator('[data-story="formula"]').waitFor()
  await page.locator('[data-story="distribution"]').waitFor({ state: 'attached' })
  const reject = page.getByRole('button', { name: /Tout refuser|Continuer sans accepter/i }).first()
  if (await reject.isVisible().catch(() => false)) await reject.click()
}
try {
  await ready()
  const chromiumBrowser = await chromium.launch({ headless: true })
  browsers.push(chromiumBrowser)
  const webkitBrowser = await webkit.launch({ headless: true })
  browsers.push(webkitBrowser)
  const cases = [
    ['desktop', { width: 1440, height: 1000 }, chromiumBrowser],
    ['laptop', { width: 1280, height: 720 }, chromiumBrowser],
    ['mobile', { width: 390, height: 844 }, chromiumBrowser],
    ['mobile-small', { width: 375, height: 667 }, chromiumBrowser],
    ['webkit-mobile', { width: 390, height: 844 }, webkitBrowser],
  ]
  for (const [name, viewport, browser] of cases) {
    const context = await contextFor(browser, viewport)
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    try {
      await open(page)
      assert.deepEqual(
        await page.locator('[data-home-section]').evaluateAll(nodes => nodes.map(n => n.dataset.homeSection)),
        ['demo', 'community', 'tracking', 'results', 'trial', 'cost', 'apply']
      )
      assert.equal(await page.locator('[data-story="formula"] nav').count(), 0)
      assert.equal(await page.locator('[data-discovery-gate="true"], [data-locked="true"], #home-masterclass, #formula-secret').count(), 0)
      await at(page, .18)
      assert.equal((await page.locator('#formula-ideas h2').innerText()).replace(/\s+/g, ' ').trim(), 'Ne demandez pas à ChatGPT d’avoir une personnalité, partagez vos idées.')
      await screenshot(page, `${name}-chat`)
      let firstPreview
      for (const [t, kind] of [[.32, 0], [.385, 1], [.445, 2], [.505, 3], [.565, 4], [.614, 5]]) {
        await at(page, t)
        const scene = page.locator(`[data-scene="formats"][data-format="${kind}"][aria-hidden="false"]`)
        await scene.waitFor({ state: 'visible' })
        const preview = await inside(page, scene.locator('[data-format-preview]>div'), `${name} format ${kind}`)
        const column = await scene.locator('[data-format-preview]').boundingBox()
        if (!firstPreview) firstPreview = column
        if (kind < 5) assert(Math.abs(column.x - firstPreview.x) < 3, `${name}: short format column shifts`)
        else assert(column.x < viewport.width / 2, `${name}: long player must stay in the left column`)
        assert(preview.width > 50)
        if (kind === 0 || kind === 5) await screenshot(page, `${name}-${kind === 0 ? 'short' : 'long'}`)
      }
      await at(page, .64)
      await page.locator('[data-journey-pane="instagram"]').waitFor({ state: 'visible' })
      await screenshot(page, `${name}-lead-magnet`)
      await at(page, .67)
      assert(Number(await page.locator('[data-journey-pane="instagram"]').evaluate(el => getComputedStyle(el).opacity)) > .95, 'Final result must not fade into an empty frame')
      await at(page, .89)
      await page.locator('[data-scene="diffusion"][aria-hidden="false"]').waitFor({ state: 'visible' })
      await screenshot(page, `${name}-diffusion`)
      await at(page, 1.07)
      assert.equal(await page.locator('[data-story="distribution"]').getAttribute('data-step'), 'multi-accounts')
      await at(page, 1.18)
      await page.locator('[data-scene="republication"][aria-hidden="false"]').waitFor({ state: 'visible' })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), `${name}: horizontal overflow`)
      assert.deepEqual(errors, [], `${name}: browser errors`)
      report.push({ name, viewport, result: 'passed', shortLongColumnAligned: true })
      console.log(`PASS ${name}: hero, animations, uninterrupted flow, section order`)
    } catch (error) {
      await screenshot(page, `${name}-failure`).catch(() => {})
      await writeFile(`${out}/${name}-failure.html`, await page.content()).catch(() => {})
      report.push({ name, result: 'failed', error: String(error), errors })
      throw error
    } finally { await context.close() }
  }
  const reduced = await contextFor(chromiumBrowser, { width: 390, height: 844 }, 'reduce')
  const page = await reduced.newPage()
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  await page.locator('[data-story="accessible"]').waitFor({ state: 'visible' })
  assert.equal(await page.locator('[data-story="formula"], [data-story="distribution"]').count(), 0)
  assert.equal(await page.locator('[data-scene="lead-magnet"]').count(), 1)
  assert.equal(await page.locator('#formula-secret').count(), 0)
  report.push({ name: 'reduced-motion', result: 'passed' })
  await reduced.close()
} finally {
  await writeFile(`${out}/report.json`, JSON.stringify(report, null, 2))
  for (const browser of browsers) await browser.close()
  if (server.pid) { try { process.kill(-server.pid, 'SIGTERM') } catch {} }
}

// Native mobile touches; actual predecessor build may be supplied for PWA migration.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { chromium } from 'playwright'

const port = Number(process.env.BLOOM_JOURNAL_PORT || 5825)
const base = '/bloom-haven/'
const url = 'http://127.0.0.1:' + port + base
const current = resolve('dist')
let release = current
const output = 'test-results/journal'
await mkdir(output, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' }
const server = createServer(async (req, res) => {
  const path = new URL(req.url, url).pathname
  const name = path === base ? 'index.html' : path.startsWith(base) ? path.slice(base.length) : ''
  try {
    if (!name || name.includes('..')) throw Error('not found')
    const body = await readFile(resolve(release, name))
    res.writeHead(200, { 'Content-Type': types[extname(name)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
  } catch { res.writeHead(404).end() }
})
await new Promise((ok, reject) => server.once('error', reject).listen(port, '127.0.0.1', ok))
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const errors = []
let taps = 0
async function open(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(url)
  await page.locator('#bed0 button').waitFor()
  assert.equal(await page.evaluate(() => navigator.maxTouchPoints > 0), true)
  const profile = () => page.evaluate(() => {
    const k = 'bloom-haven.v1'
    if (localStorage[k] !== localStorage[k + '.backup']) throw Error('save mirrors diverged')
    return JSON.parse(localStorage[k]).data
  })
  const game = async () => (await profile()).game
  const button = cmd => page.locator('[data-cmd="' + cmd + '"]:visible').first()
  const tap = async (...cmds) => {
    for (const cmd of cmds) { await button(cmd).tap(); taps++ }
  }
  const shot = name => page.screenshot({ path: output + '/' + width + 'x' + height + '-' + name + '.png', animations: 'disabled', scale: 'css' })
  return { ctx, page, profile, game, button, tap, shot }
}
async function layout(page) {
  const issues = await page.locator('#panel').evaluate(panel => {
    const sheet = panel.querySelector('.sheet')
    const issues = []
    if (sheet.scrollWidth > sheet.clientWidth + 1) issues.push('horizontal overflow')
    for (const b of sheet.querySelectorAll('.journalCard button,.journalActive button')) {
      const r = b.getBoundingClientRect()
      if (r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 2) issues.push([b.dataset.cmd, r.width, r.height, b.scrollWidth])
    }
    return issues
  })
  assert.deepEqual(issues, [])
}
const journal = ['open:mission', 'open:journal']
async function retryAndCraft(width, height, complete) {
  const { ctx, page, game, profile, tap, button, shot } = await open(width, height)
  try {
    await tap(...journal)
    assert.match(await page.locator('.journalHead').innerText(), /0\/12/)
    assert.equal(await page.locator('.journalCard').count(), 12)
    assert.equal(await page.locator('.journalCard button:enabled').count(), 2)
    await layout(page)
    await shot('stamp-book')
    await tap('journalStart:1')
    assert.ok(await button('journalClaim:1').isDisabled())
    await shot('active')
    if (!complete) return
    await tap('close', 'quick:harvest', ...journal)
    assert.match(await page.locator('.journalGoal').first().innerText(), /1\/3/)
    const stock = (await game()).stock
    await tap('journalCancel:1', 'journalStart:1')
    assert.deepEqual((await game()).stock, stock)
    assert.match(await page.locator('.journalGoal').first().innerText(), /0\/3/)
    assert.ok(await button('journalClaim:1').isDisabled())
    await tap('close', 'open:seeds', 'select:2', 'plot:0', 'plot:1', 'plot:2', 'quick:water')
    await page.waitForFunction(() => document.querySelectorAll('#plots .ripe').length === 4)
    await tap('quick:harvest', ...journal)
    assert.match(await page.locator('.journalGoal').first().innerText(), /3\/3/)
    assert.ok(await button('journalClaim:1').isDisabled())
    await tap('recipe:16', 'craft:16')
    await tap('close', ...journal)
    assert.ok(await button('journalClaim:1').isEnabled())
    const before = await game()
    await shot('ready')
    await tap('journalClaim:1')
    const after = await game()
    assert.equal(after.coins, before.coins + 35)
    assert.deepEqual(after.stock, before.stock)
    assert.deepEqual(after.journal, { earned: [1] })
    assert.equal(await button('journalStart:1').count(), 0)
    await shot('earned')
    await tap('close')
    const saved = await profile()
    await page.reload()
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), saved)
    await tap('open:map')
    assert.match(await button('open:journal').innerText(), /1\/2/)
    await tap('open:journal')
    assert.match(await page.locator('.journalHead').innerText(), /1\/12/)
    console.log(width, height, 'fresh journal, cancellation, new baseline, real crafting, stamp once and map/reload')
  } finally { await ctx.close() }
}
async function migrate(previous) {
  release = resolve(previous)
  const { ctx, page, profile, game, button, tap, shot } = await open(390, 844)
  try {
    assert.equal(await button('quick:harvest').count(), 1)
    await tap('quick:harvest', 'deliver')
    const before = await profile()
    assert.equal(before.game.journal, undefined)
    await tap('open:settings', 'open:offline', 'offline:download')
    await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor({ timeout: 30000 })
    release = current
    await tap('offline:download')
    await page.locator('#network').filter({ hasText: '새 버전 준비 완료' }).waitFor({ timeout: 30000 })
    await Promise.all([page.waitForEvent('load'), tap('offline:apply')])
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), before)
    await tap(...journal, 'journalStart:0')
    assert.match(await page.locator('.journalGoal').first().innerText(), /0\/3/)
    await tap('close')
    const active = await profile()
    await ctx.setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    assert.deepEqual(await profile(), active)
    await tap('open:seeds', 'select:1', 'plot:0', 'plot:1', 'open:seeds', 'select:0', 'plot:2', 'plot:3', 'quick:water')
    await page.waitForFunction(() => document.querySelectorAll('#plots .ripe').length === 5)
    await tap('quick:harvest', ...journal)
    assert.ok(await button('journalClaim:0').isEnabled())
    const ready = await game()
    await tap('journalClaim:0')
    const got = await game()
    assert.deepEqual(got.stock, ready.stock)
    assert.equal(got.coins, ready.coins + 35)
    assert.deepEqual(got.journal, { earned: [0] })
    await shot('offline-stamp')
    await tap('close')
    const saved = await profile()
    assert.ok((await page.reload()).fromServiceWorker())
    assert.deepEqual(await profile(), saved)
    console.log('previous production state -> UI worker upgrade -> existing save identical -> offline new journal completed -> offline reload')
  } finally { release = current; await ctx.close() }
}
try {
  if (process.env.BLOOM_PREVIOUS_DIST) await migrate(process.env.BLOOM_PREVIOUS_DIST)
  await retryAndCraft(320, 568, true)
  await retryAndCraft(568, 320, false)
  assert.deepEqual(errors, [])
  console.log('Mobile journal verified', { taps })
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}

// Real mobile touch with optional previous production dist and local PWA.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { chromium } from 'playwright'

const port = Number(process.env.BLOOM_QUICK_PORT || 5824)
const base = '/bloom-haven/'
const url = 'http://127.0.0.1:' + port + base
const current = resolve('dist')
let release = current
const output = 'test-results/quick-garden'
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
  const issues = await page.locator('.gardenCounts .quick').evaluateAll(buttons => buttons.flatMap(b => {
    const r = b.getBoundingClientRect()
    return r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 1 ||
      !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) ? [b.dataset.cmd] : []
  }))
  assert.deepEqual(issues, [])
}
async function fresh(width, height, offline) {
  const { ctx, page, profile, game, button, tap, shot } = await open(width, height)
  try {
    await layout(page)
    assert.equal(await page.evaluate(() => navigator.maxTouchPoints > 0), true)
    await shot('home')
    await tap('quick:harvest')
    assert.deepEqual((await game()).stock.slice(0, 3), [1, 1, 1])
    assert.ok(await button('quick:harvest').isDisabled())
    await tap('quick:water')
    assert.ok(await button('quick:water').isDisabled())
    assert.ok((await game()).plots[4].ready > 1)
    await tap('deliver', 'open:mission', 'claim:0', 'close', 'open:grow', 'shop', 'close', 'open:seeds')
    assert.equal((await game()).coins, 6)
    assert.match(await button('select:2').innerText(), /지금 2\/5칸 가능/)
    await shot('seed-quote')
    await tap('select:2', 'open:batch')
    assert.match(await button('many:2').innerText(), /2\/5칸/)
    assert.match(await page.locator('.budgetNote').innerText(), /3칸은 비워/)
    await shot('batch-quote')
    await tap('many:2')
    let g = await game()
    assert.equal(g.coins, 0)
    assert.equal(g.plots.filter(p => p?.crop === 2).length, 2)
    assert.equal(g.plots.filter(p => !p).length, 3)
    assert.ok(await button('many:2').isDisabled())
    await tap('close')
    const before = await profile()
    await tap('plot:' + g.plots.findIndex(p => !p))
    assert.match(await page.locator('#toast').innerText(), /코인이 부족/)
    assert.deepEqual(await profile(), before)
    await tap('open:seeds', 'select:0', 'open:batch')
    assert.match(await button('many:2').innerText(), /3\/3칸/)
    await tap('many:2', 'close', 'quick:water')
    assert.ok(await button('quick:water').isDisabled())
    g = await game()
    assert.equal(g.coins, 0)
    const planted = g.plots.map(p => p.crop)
    const saved = await profile()
    await page.reload()
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), saved)
    if (offline) {
      await tap('open:settings', 'open:offline', 'offline:download')
      await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor({ timeout: 30000 })
      await tap('close')
      await ctx.setOffline(true)
      const response = await page.reload()
      assert.ok(response.fromServiceWorker())
      assert.deepEqual(await profile(), saved)
    }
    await page.waitForFunction(() => document.querySelectorAll('#plots .ripe').length === 6)
    await shot('all-ripe')
    const old = await game()
    await tap('quick:harvest')
    g = await game()
    assert.ok(g.plots.every(p => p === null))
    assert.deepEqual(g.stock, old.stock.map((n, id) => n + planted.filter(crop => crop === id).length))
    assert.ok(await button('quick:harvest').isDisabled())
    const after = await profile()
    await page.reload()
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), after)
    await layout(page)
    console.log(width, height, 'bulk care, partial spend, rejection, free retry, reload' + (offline ? ', offline service worker' : ''))
  } finally { await ctx.close() }
}
async function migrate(previous) {
  release = resolve(previous)
  const { ctx, page, profile, button, tap } = await open(390, 844)
  try {
    assert.equal(await button('quick:harvest').count(), 0)
    await tap('plot:0', 'deliver', 'open:mission', 'claim:0', 'close', 'open:grow', 'shop', 'close', 'open:seeds', 'select:2', 'plot:3')
    const before = await profile()
    assert.equal(before.game.coins, 3)
    await tap('open:settings', 'open:offline', 'offline:download')
    await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor({ timeout: 30000 })
    release = current
    await tap('offline:download')
    await page.locator('#network').filter({ hasText: '새 버전 준비 완료' }).waitFor({ timeout: 30000 })
    await Promise.all([page.waitForEvent('load'), tap('offline:apply')])
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), before)
    await tap('quick:water')
    const after = await profile()
    assert.ok(after.game.plots[3].ready > 1 && after.game.plots[4].ready > 1)
    await ctx.setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    assert.deepEqual(await profile(), after)
    console.log('previous production UI save -> update -> original v1 data -> quick water -> offline reload')
  } finally { release = current; await ctx.close() }
}
try {
  if (process.env.BLOOM_PREVIOUS_DIST) await migrate(process.env.BLOOM_PREVIOUS_DIST)
  for (const [w, h, offline] of [[320, 568, false], [390, 844, true], [568, 320, false]]) await fresh(w, h, offline)
  assert.deepEqual(errors, [])
  console.log('Mobile quick care verified', { taps })
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}

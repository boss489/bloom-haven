// Normal-entry mobile touch: mixed planting, real deadline forecast and previous PWA update.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { chromium } from 'playwright'

const port = Number(process.env.BLOOM_MIXED_PORT || 5826)
const base = '/bloom-haven/'
const url = 'http://127.0.0.1:' + port + base
const current = resolve('dist')
let release = current
const output = 'test-results/mixed-garden'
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
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(url)
  await page.locator('#bed0 button').waitFor()
  assert.equal(await page.evaluate(() => navigator.maxTouchPoints > 0), true)
  const profile = () => page.evaluate(() => {
    const k = 'bloom-haven.v1'
    if (localStorage[k] !== localStorage[k + '.backup']) throw Error('save mirrors diverged')
    return JSON.parse(localStorage[k]).data
  })
  const game = async () => (await profile()).game
  const button = cmd => page.locator('#home:not([inert]) [data-cmd="' + cmd + '"]:visible, #shade:not([hidden]) #panel [data-cmd="' + cmd + '"]:visible').first()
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
    for (const b of sheet.querySelectorAll('.batchPlanner button')) {
      const r = b.getBoundingClientRect()
      if (r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 2) issues.push([b.dataset.cmd, r.width, r.height, b.scrollWidth])
    }
    return issues
  })
  assert.deepEqual(issues, [])
}
async function mixed(t) {
  const { page, profile, game, button, tap, shot } = t
  assert.equal((await game()).coins, 6)
  await tap('open:batch', 'open:seeds', 'select:2')
  assert.equal(await page.locator('#title').innerText(), '한꺼번에 가꾸기')
  assert.match(await button('many:2').innerText(), /2\/5칸/)
  await tap('batchCount:-1')
  assert.match(await button('many:2').innerText(), /1\/5칸/)
  assert.ok(await button('batchCount:-1').isDisabled())
  await tap('open:seeds', 'close') // Cancel seed change without losing the chosen count.
  assert.match(await button('many:2').innerText(), /1\/5칸/)
  await tap('batchCount:max', 'batchCount:-1')
  await layout(page)
  await shot('one-seed')
  await tap('many:2')
  let g = await game()
  assert.equal(g.coins, 3)
  assert.equal(g.plots.filter(p => p?.crop === 2).length, 1)
  assert.equal(g.plots.filter(p => !p).length, 4)
  await tap('open:seeds', 'select:1')
  assert.match(await button('many:2').innerText(), /1\/4칸/)
  await tap('many:2')
  assert.equal((await game()).coins, 1)
  await tap('open:seeds', 'select:2')
  assert.ok(await button('many:2').isDisabled())
  assert.match(await page.locator('.budgetNote').innerText(), /코인이 부족/)
  const before = await profile()
  await tap('close', 'plot:' + (await game()).plots.findIndex(p => !p))
  assert.match(await page.locator('#toast').innerText(), /코인이 부족/)
  assert.deepEqual(await profile(), before)
  await tap('open:batch', 'open:seeds', 'select:0', 'batchCount:-1')
  assert.match(await button('many:2').innerText(), /2\/3칸/)
  await tap('many:2')
  g = await game()
  assert.equal(g.coins, 1)
  assert.equal(g.plots.filter(p => !p).length, 1)
  assert.deepEqual(g.plots.filter(Boolean).map(p => p.crop).sort(), [0, 0, 0, 1, 2])
  assert.match(await page.locator('#harvestForecast').innerText(), /물 필요 3/)
  await shot('mixed-dry')
  await tap('many:1')
  const growing = await page.locator('#harvestForecast').innerText()
  assert.match(growing, /3송이 · \d+초 후/)
  assert.match(growing, /해바라기/)
  assert.match(growing, /튤립/)
  await shot('mixed-growing')
  const beforeTick = await page.locator('#harvestForecast').innerText()
  await page.waitForFunction(text => document.getElementById('harvestForecast').innerText !== text, beforeTick)
  // Actual saved deadlines ripen at separate times; the batch button updates automatically.
  await page.waitForFunction(() => document.querySelector('[data-cmd="many:0"]:enabled')?.textContent.includes('5송이'))
  await shot('all-ripe')
  const old = await game()
  await tap('many:0')
  const after = await game()
  assert.ok(after.plots.every(p => p === null))
  assert.deepEqual(after.stock.slice(0, 3), [old.stock[0] + 3, old.stock[1] + 1, old.stock[2] + 1])
  assert.equal(after.coins, 1)
  assert.ok(await button('many:0').isDisabled())
  await tap('close')
  const saved = await profile()
  await page.reload()
  await page.locator('#bed0 button').waitFor()
  assert.deepEqual(await profile(), saved)
}
async function fresh(width, height) {
  const t = await open(width, height)
  try {
    await t.tap('quick:harvest', 'deliver', 'open:mission', 'claim:0', 'close', 'open:grow', 'shop', 'close')
    await mixed(t)
    console.log(width, height, 'mixed seed quantities, reserve open bed, rejection/free retry, live schedule, exact harvest and reload')
  } finally { await t.ctx.close() }
}
async function migrate(previous) {
  release = resolve(previous)
  const t = await open(390, 844)
  const { ctx, page, profile, game, button, tap } = t
  try {
    assert.equal(await button('quick:harvest').count(), 1)
    await tap('quick:harvest', 'deliver', 'open:mission', 'claim:0', 'close', 'open:grow', 'shop', 'close')
    await tap('open:mission', 'open:journal', 'journalStart:0', 'close')
    const before = await profile()
    assert.equal(before.game.coins, 6)
    assert.equal(before.game.journal.active.id, 0)
    await tap('open:settings', 'open:offline', 'offline:download')
    await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor({ timeout: 30000 })
    release = current
    await tap('offline:download')
    await page.locator('#network').filter({ hasText: '새 버전 준비 완료' }).waitFor({ timeout: 30000 })
    await Promise.all([page.waitForEvent('load'), tap('offline:apply')])
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), before)
    await ctx.setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await mixed(t)
    assert.deepEqual((await game()).journal, before.game.journal)
    await tap('open:mission', 'open:journal')
    assert.match(await page.locator('.journalGoal').first().innerText(), /3\/3/)
    assert.match(await page.locator('.journalGoal').nth(1).innerText(), /1\/2/)
    console.log('previous production save + active journal preserved, worker UI upgrade, offline mixed planting and journal progress')
  } finally { release = current; await ctx.close() }
}
try {
  if (process.env.BLOOM_PREVIOUS_DIST) await migrate(process.env.BLOOM_PREVIOUS_DIST)
  await fresh(320, 568)
  await fresh(568, 320)
  assert.deepEqual(errors, [])
  console.log('Mobile mixed planting verified', { taps })
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}

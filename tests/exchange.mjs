// Normal-entry mobile touch: regional flower basket, reserved inventory and previous PWA update.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { chromium } from 'playwright'

const port = Number(process.env.BLOOM_EXCHANGE_PORT || 5827)
const base = '/bloom-haven/'
const url = 'http://127.0.0.1:' + port + base
const current = resolve('dist')
let release = current
const output = 'test-results/exchange'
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
async function checkLayout(page) {
  const issues = await page.locator('#panel').evaluate(panel => {
    const sheet = panel.querySelector('.sheet')
    const issues = []
    if (sheet.scrollWidth > sheet.clientWidth + 1) issues.push('horizontal overflow')
    for (const b of sheet.querySelectorAll('.basketSlot button, button.basketSlot, .basketAdd, .basketSeed, .exchangeCard button')) {
      const r = b.getBoundingClientRect()
      if (r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 2) issues.push([b.dataset.cmd, r.width, r.height, b.scrollWidth])
    }
    return issues
  })
  assert.deepEqual(issues, [])
}
async function market(t) {
  const { page, profile, game, button, tap, shot } = t
  await tap('open:orders', 'open:exchange')
  await checkLayout(page)
  assert.equal(await button('exchangePick:1').isDisabled(), true)
  assert.match(await page.locator('.museum').innerText(), /배지 0\/6/)
  assert.equal(await button('display:windmill').count(), 0)
  await page.locator('#toast:not(.show)').waitFor({ state: 'attached' })
  await shot('villages')
  await tap('exchangePick:0')
  const original = await profile()
  assert.equal(original.game.stock[0], 1)
  await tap('exchangeAdd:0', 'exchangeAdd:0', 'exchangeAdd:1', 'exchangeAdd:1')
  assert.ok(await button('exchangeDeliver').isDisabled())
  assert.match(await page.locator('.basketStatus').innerText(), /데이지 2.*튤립 1/)
  assert.deepEqual(await profile(), original)
  await shot('shortage')
  await tap('exchangeRemove:3', 'exchangeAdd:2')
  assert.match(await page.locator('.basketMetrics').innerText(), /3\/2/)
  assert.ok(await button('exchangeDeliver').isDisabled())
  await tap('exchangeClear')
  assert.deepEqual(await profile(), original)
  await tap('exchangeAdd:0', 'exchangeAdd:0', 'exchangeAdd:1', 'exchangeAdd:1')
  await checkLayout(page)
  await tap('select:0', 'plot:0', 'open:seeds', 'select:1', 'plot:1', 'quick:water')
  await page.waitForFunction(() => document.querySelector('[data-cmd="quick:harvest"]:enabled')?.textContent.includes('3'))
  await tap('quick:harvest')
  const ready = await profile()
  assert.deepEqual(ready.game.stock.slice(0,3), [3,2,1])
  await tap('open:orders', 'open:exchange', 'exchangePick:0')
  assert.match(await page.locator('.basketStatus').innerText(), /모든 조건 달성/)
  assert.equal(await button('exchangeDeliver').isEnabled(), true)
  assert.match(await button('exchangeDeliver').innerText(), /49코인/)
  await shot('ready')
  await tap('exchangeDeliver')
  const done = await profile()
  assert.equal(done.game.coins, ready.game.coins + 49)
  assert.deepEqual(done.game.stock.slice(0,3), [1,0,1])
  assert.deepEqual(done.game.exchanges, [{ id:0,flowers:[0,0,1,1] }])
  assert.equal(done.pin, original.pin)
  assert.equal(done.game.orders, original.game.orders)
  await shot('badge')
  assert.equal(await button('exchangeDeliver').count(),0)
  await tap('open:exchange', 'exchangePick:0')
  assert.equal(await button('exchangeDeliver').count(),0)
  assert.deepEqual(await profile(), done)
  await tap('close')
  await page.reload()
  await page.locator('#bed0 button').waitFor()
  assert.deepEqual(await profile(),done)
  await tap('open:orders', 'open:exchange')
  assert.match(await page.locator('.museum').innerText(), /배지 1\/6/)
  assert.equal(await button('display:windmill').count(), 0)
  await tap('exchangePick:0')
  assert.equal(await button('exchangeDeliver').count(),0)
  await tap('open:exchange','open:orders','deliver')
  assert.equal((await game()).orders,original.game.orders+1)
  assert.deepEqual((await game()).exchanges,done.game.exchanges)
}
async function fresh(width,height) {
  const t = await open(width,height)
  try {
    await t.tap('quick:harvest')
    await market(t)
    console.log(width,height,'actual touch, locked village, rejected shortage and wrong combination, free cultivation retry, protected order, exact single award and reload')
  } finally { await t.ctx.close() }
}
async function migrate(previous) {
  release=resolve(previous)
  const t=await open(390,844)
  const {ctx,page,profile,game,tap}=t
  try {
    await tap('quick:harvest','open:mission','open:journal','journalStart:0','close')
    const before=await profile()
    assert.equal(before.game.exchanges,undefined)
    await tap('open:settings','open:offline','offline:download')
    await page.locator('#network').filter({hasText:'오프라인 준비 완료'}).waitFor({timeout:30000})
    release=current
    await tap('offline:download')
    await page.locator('#network').filter({hasText:'새 버전 준비 완료'}).waitFor({timeout:30000})
    await Promise.all([page.waitForEvent('load'),tap('offline:apply')])
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(),before)
    await ctx.setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    await market(t)
    assert.deepEqual((await game()).journal,before.game.journal)
    console.log('previous PWA release + active journal preserved, updated through UI, full offline basket delivery, reload and original story delivery')
  } finally { release=current; await ctx.close() }
}
try {
  if(process.env.BLOOM_PREVIOUS_DIST) await migrate(process.env.BLOOM_PREVIOUS_DIST)
  await fresh(320,568)
  await fresh(568,320)
  assert.deepEqual(errors,[])
  console.log('Mobile flower market verified', {taps})
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)) }

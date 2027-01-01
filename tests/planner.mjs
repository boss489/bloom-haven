// Chromium touchscreen only. Optional input is an actual festival storageState
// from a previous build, with no outstanding order, stock or planted flowers.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { validGame } from '../src/engine.ts'

const url = 'http://127.0.0.1:5212/bloom-haven/'
const key = 'bloom-haven.v1'
const previous = process.argv[2] && JSON.parse(await readFile(process.argv[2], 'utf8'))
const browser = await chromium.launch()
const errors = []
let taps = 0,
  reloads = 0,
  checks = 0,
  targets = 0
console.log('Chromium', browser.version())

async function play(width, height, offline, storageState) {
  const name = [storageState ? 'festival' : 'new', width, offline ? 'offline' : 'online'].join('-')
  const start = taps
  const page = await browser.newPage({
    viewport: { width, height },
    storageState,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const state = async () => {
    const data = await page.evaluate((k) => {
      const raw = localStorage.getItem(k)
      if (!raw || raw !== localStorage.getItem(k + '.backup')) throw Error('Save mirror mismatch')
      return JSON.parse(raw).data
    }, key)
    assert.ok(validGame(data.game))
    return data
  }
  async function tap(...commands) {
    for (const cmd of commands) {
      const scope = (await page.isVisible('#shade')) ? '#panel' : '#home'
      const locator = page.locator(scope + ' [data-cmd="' + cmd + '"]').first()
      await locator.tap()
      taps++
    }
  }
  async function layout() {
    const result = await page.evaluate(() => {
      const sheet = document.querySelector('#shade:not([hidden]) .sheet')
      const area = sheet || document.querySelector('#home')
      const issues = []
      if (area.scrollWidth > area.clientWidth + 1) issues.push('overflow')
      const buttons = document.querySelectorAll(sheet ? '#panel button' : '#home button')
      for (const b of buttons) {
        const r = b.getBoundingClientRect()
        if (!r.height) continue
        if (
          r.width < 44 ||
          r.height < 44 ||
          r.left < 0 ||
          r.right > innerWidth + 0.5 ||
          (!sheet && (r.top < 0 || r.bottom > innerHeight + 0.5)) ||
          (!b.matches('.plot') &&
            (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 2))
        )
          issues.push([b.dataset.cmd, r.width, r.height, b.scrollWidth, b.scrollHeight])
        const x = r.left + r.width / 2,
          y = r.top + r.height / 2
        if (
          (!sheet ||
            !sheet.contains(b) ||
            (y > sheet.getBoundingClientRect().top && y < sheet.getBoundingClientRect().bottom - 1)) &&
          !b.contains(document.elementFromPoint(x, y))
        )
          issues.push(['blocked', b.dataset.cmd])
      }
      return { issues, count: buttons.length }
    })
    assert.deepEqual(result.issues, [], name + ' ' + JSON.stringify(result.issues))
    checks++
    targets += result.count
  }
  const shot = async (label) => {
    await page.locator('#toast.show').waitFor({ state: 'hidden' })
    await layout()
    await page.screenshot({
      path: 'test-results/planner/' + name + '-' + label + '.png',
      scale: 'css',
      animations: 'disabled',
    })
  }
  const counts = async (dry, growing, ripe) => {
    const got = await page.locator('.gardenCounts b').allTextContents()
    assert.deepEqual(got.map(Number), [dry, growing, ripe])
    for (const [selector, count] of Object.entries({ dry, growing, ripe }))
      assert.equal(await page.locator('#plots .' + selector).count(), count)
    await layout()
  }
  const resume = async (disconnected) => {
    const before = await state()
    const response = await page.reload()
    if (disconnected) assert.ok(response.fromServiceWorker())
    await page.locator('#bed0').waitFor()
    assert.equal(await page.evaluate(() => navigator.onLine), !disconnected)
    assert.deepEqual(await state(), before)
    reloads++
  }
  const next = async (cmd) => {
    const nextButton = page.locator('#work .next')
    assert.equal(await nextButton.getAttribute('data-cmd'), cmd)
    await nextButton.tap()
    taps++
  }
  await page.goto(url)
  await page.locator('#bed0').waitFor()
  assert.ok(await page.evaluate(() => navigator.maxTouchPoints > 0))
  if (storageState) {
    const old = JSON.parse(storageState.origins[0].localStorage.find((item) => item.name === key).value)
    assert.deepEqual(await state(), old.data)
    if (await page.isVisible('#shade')) await tap('collect')
  }
  if (offline) {
    await tap('open:settings', 'open:offline', 'offline:download')
    await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor()
    await page.context().setOffline(true)
    await resume(true)
  }
  if (!storageState) {
    await counts(1, 0, 3)
    await shot('start')
    await next('tend:harvest')
    await counts(1, 0, 2)
    assert.deepEqual((await state()).game.stock.slice(0, 3), [1, 0, 0])
    await next('deliver')
    await shot('second')
    await page.locator('#work .orderInfo').tap()
    taps++
    await shot('shop')
    await tap('tend:harvest')
    await next('deliver')
    await next('tend:water')
    await next('tend:plant')
    await next('tend:water')
    await next('tend:plant')
    await next('tend:water')
    await counts(0, 3, 0)
    await next('tend:care')
    await resume(offline)
    await page.locator('.ripe').nth(2).waitFor()
    await counts(0, 0, 3)
    await next('tend:harvest')
    await next('deliver')
    await tap('open:grow', 'shop', 'close')
    await shot('quote')
    const coins = (await state()).game.coins
    await next('plan')
    assert.equal((await state()).game.coins, coins - 2)
    await counts(3, 0, 0)
    await next('tend:water')
    await page.locator('.ripe').nth(2).waitFor()
    await next('tend:harvest')
    await next('wrap:15')
    await next('deliver')
    assert.equal((await state()).game.orders, 4)
  } else {
    const before = await state()
    await counts(0, 0, 0)
    await shot('collections')
    await tap('open:gallery', 'close', 'open:orders')
    await shot('goals')
    await tap('open:studio', 'pair:0', 'choose:0')
    await shot('request')
    assert.deepEqual(
      await page
        .locator('.ingredients tbody tr')
        .evaluateAll((rows) =>
          rows.map((row) => [...row.querySelectorAll('td')].map((t) => Number(t.textContent))),
        ),
      [
        [5, 0, 0, 5],
        [1, 0, 0, 1],
        [2, 0, 0, 2],
      ],
    )
    await page.locator('.ingredients').scrollIntoViewIfNeeded()
    await shot('shortages')
    await tap('close')
    await shot('pinned')
    await next('plan')
    await counts(8, 0, 0)
    assert.equal((await state()).game.coins, before.game.coins - 8)
    await resume(offline)
    await next('tend:water')
    await counts(0, 8, 0)
    // Leave the garden while the short crops mature. No clock adjustments.
    await page.goto('about:blank')
    await page.waitForTimeout(4300)
    const result = await page.goto(url)
    if (offline) assert.ok(result.fromServiceWorker())
    await page.locator('#bed0').waitFor()
    await counts(0, 0, 8)
    await shot('ripe')
    await next('tend:harvest')
    await next('wrap:15')
    await tap('open:orders')
    assert.deepEqual(
      await page
        .locator('.ingredients tbody tr')
        .evaluateAll((rows) =>
          rows.map((row) => [...row.querySelectorAll('td')].map((t) => Number(t.textContent))),
        ),
      [
        [3, 3, 0, 0],
        [2, 2, 0, 0],
      ],
    )
    await tap('close')
    await tap('open:book', 'open:bag', 'sell:15')
    assert.equal(await page.locator('#title').innerText(), '주문용 재고 확인')
    await tap('keep', 'close')
    await resume(offline)
    await next('wrap:16')
    await next('photo:0')
    await tap('close', 'open:album', 'route:0', 'visit:0', 'close')
    await next('plan')
    await next('tend:water')
    await page.locator('.ripe').nth(4).waitFor()
    await next('tend:harvest')
    await next('wrap:15')
    await next('post:0:0')
    await tap('close')
    const end = await state()
    assert.deepEqual(end.game.photos, [0])
    assert.equal(end.game.letters[0], 1)
    assert.equal(end.pin, 0)
    assert.deepEqual(end.game.exhibits, before.game.exhibits)
    assert.deepEqual(end.game.fairPhoto, before.game.fairPhoto)
    assert.deepEqual(end.market, before.market)
    await page.setViewportSize({ width: height, height: width })
    await shot('landscape')
    await tap('open:orders', 'pin:deliver', 'close')
    await shot('progress')
    const totals = await page.locator('#work .collection small').allTextContents()
    assert.deepEqual(totals.slice(0, 2), ['1/24', '1/24'])
    await tap('open:orders')
    assert.match(await page.locator('.goals').innerText(), /단체 사진까지 3팀/)
    await tap('close')
  }
  await resume(offline)
  if (offline) {
    await page.context().setOffline(false)
    await resume(false)
  }
  console.log(name, taps - start, 'taps passed')
  await page.close()
}
try {
  for (const storage of previous ? [undefined, previous] : [undefined]) {
    for (const [w, h, offline] of [
      [320, 568, false],
      [390, 844, true],
      [390, 844, false],
      [320, 568, true],
    ])
      await play(w, h, offline, storage)
  }
  assert.deepEqual(errors, [])
  console.log({ taps, reloads, checks, targets, errors })
} finally {
  await browser.close()
}

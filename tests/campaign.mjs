// Run against this project's Vite server with Node 24. The persistent game
// snapshot is only read. Every change goes through the on-screen buttons.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bouquets, crops, missions, story, upgrades, validGame } from '../src/engine.ts'

const url = 'http://127.0.0.1:5212/bloom-haven/'
const includeLetters = process.argv.includes('--letters')
const includeExhibition = process.argv.includes('--exhibition')
const shots = includeLetters
  ? 'test-results/letters/'
  : includeExhibition
    ? 'test-results/exhibition/'
    : 'docs/screenshots/'
const shot = shots + 'festival.png'
const browser = await chromium.launch()
const errors = []
let taps = 0
let clicks = 0
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  })
  page.setDefaultTimeout(8000)
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('bloom-haven.v1')).data)
  const state = async () => {
    const { game } = await snapshot()
    assert.ok(validGame(game), 'invalid campaign snapshot after ' + game.orders + ' deliveries')
    return game
  }
  async function touch(scope, cmd) {
    await page.locator(scope + ' [data-cmd="' + cmd + '"]').tap()
    taps++
  }

  // Use touchscreen taps for each story delivery, region unlock and initial
  // harvest. Speed up repeat actions by clicking controls in the active view.
  async function press(...steps) {
    clicks += await page.evaluate((steps) => {
      let count = 0
      function control(cmd) {
        const scope =
          document.querySelector('#shade:not([hidden]) #panel') ?? document.querySelector('#home')
        const btn = scope.querySelector('button[data-cmd="' + cmd + '"]')
        if (!btn || btn.disabled || btn.closest('[hidden]')) {
          throw Error(
            'Unavailable ' +
              cmd +
              ' in ' +
              scope.id +
              ' · ' +
              document.querySelector('#toast').textContent,
          )
        }
        return btn
      }
      function click(cmd) {
        control(cmd).click()
        count++
      }
      for (const step of steps) {
        if (typeof step === 'string') {
          click(step)
          continue
        }
        // One flower at a time. Re-read after every tap because growth can
        // finish by itself before four care taps have been applied.
        const cmd = 'plot:' + step.plot
        for (let n = 0; n < step.count; n++) {
          if (control(cmd).classList.contains('empty')) click(cmd)
          if (control(cmd).classList.contains('dry')) click(cmd)
          for (let i = 0; i < 4 && control(cmd).classList.contains('growing'); i++) click(cmd)
          if (!control(cmd).classList.contains('ripe')) throw Error('Expected ripe flower at ' + cmd)
          click(cmd)
        }
      }
      return count
    }, steps)
  }

  async function prepare(g, order) {
    const need = crops.map(() => 0)
    const craft = []
    for (const { id, count } of order.needs) {
      if (id < crops.length) need[id] += count
      else {
        for (let n = g.stock[id]; n < count; n++) {
          craft.push('craft:' + id)
          for (const part of bouquets[id - crops.length].needs) need[part.id] += part.count
        }
      }
    }
    let selected = g.selected
    for (const [id, target] of need.entries()) {
      if (target <= g.stock[id]) continue
      const steps = selected === id ? [] : ['open:seeds', 'select:' + id]
      selected = id
      await press(...steps, { plot: 0, count: target - g.stock[id] })
    }
    if (craft.length) await press('open:craft', ...craft, 'close')
    const ready = await state()
    for (const n of order.needs) {
      assert.ok(ready.stock[n.id] >= n.count, 'missing item ' + n.id + ' for ' + order.title)
    }
  }

  await page.goto(url)
  if (process.argv.includes('--offline')) {
    await touch('#hud', 'open:settings')
    await touch('#panel', 'open:offline')
    await touch('#panel', 'offline:download')
    await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor()
    await page.context().setOffline(true)
    assert.ok((await page.reload()).fromServiceWorker())
    assert.equal(await page.evaluate(() => navigator.onLine), false)
    console.log('Starting offline', await page.locator('script').first().getAttribute('src'))
  }
  if (includeExhibition) {
    await touch('#work', 'open:craft')
    assert.equal(await page.locator('[data-cmd="open:gallery"]').count(), 0)
    await touch('#panel', 'close')
  }
  await touch('#plots', 'plot:0')
  assert.equal((await state()).stock[0], 1)
  await press('plot:1', 'plot:2', { plot: 4, count: 1 })
  const visited = []
  for (let number = 1; number <= 36; number++) {
    const g = await state()
    const order = story(g)
    assert.ok(order, 'story missing at ' + number)
    await prepare(g, order)
    await touch('#work', 'deliver')
    const after = await state()
    assert.equal(after.orders, number, order.title)
    if (number % 6 === 0 && number < 36) {
      await page.locator('#panel [data-cmd="stage"]').waitFor()
      await touch('#panel header', 'close')
    }
    if (number === 36) {
      await page.locator('#panel #title').filter({ hasText: '꽃 축제' }).waitFor()
      await page.locator('#toast:not(.show)').waitFor({ state: 'attached' })
      await page.screenshot({ path: shot, animations: 'disabled', scale: 'css' })
      await touch('#panel header', 'close')
    }
    const rewards = missions(after).filter((m) => !after.claimed.includes(m.id) && m.count >= m.target)
    if (rewards.length) await press('open:mission', ...rewards.map((m) => 'claim:' + m.id), 'close')
    if (number % 6 === 0 && number < 36) {
      const options = upgrades(await state())
      const facilities = options.filter((o) => o.type !== 'stage' && !o.max && !o.locked)
      await touch('#nav', 'open:grow')
      await press(...facilities.map((o) => o.type))
      await touch('#panel', 'stage')
      await page.locator('#panel #title').filter({ hasText: '새로운 꽃길' }).waitFor()
      await touch('#panel header', 'close')
      const next = await state()
      assert.equal(next.stage, number / 6)
      if (next.plots.length > g.plots.length) {
        await page.setViewportSize({ width: 320, height: 480 })
        const insets = await page.addStyleTag({ content: ':root{--safeT:30px;--safeB:20px}' })
        const targets = await page.locator('#plots .plot').evaluateAll(buttons => buttons.map(b => {
          const r = b.getBoundingClientRect()
          const exposed = b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          return exposed && r.width >= 44 && r.height >= 44
        }))
        assert.deepEqual(targets, Array(next.plots.length).fill(true), 'compact expanded garden')
        await insets.evaluate(el => el.remove())
        await page.setViewportSize({ width: 390, height: 844 })
      }
      visited.push(next.coins)
      console.log('Area', next.stage + 1, 'orders', number, 'coins', next.coins)
    }
  }

  const { game, market } = await snapshot()
  assert.deepEqual([game.shop, game.greenhouse, game.plots.length], [3, 3, 12])
  assert.deepEqual([game.orders, game.dailyTotal, game.extras, game.wins], [36, 0, 0, 0])
  assert.deepEqual([market.receipts.length, market.grants.length, market.ads], [0, 0, 0])
  assert.equal([...game.harvested, ...game.crafted].filter(Boolean).length, 23)
  assert.deepEqual([...visited, game.coins], [157, 402, 616, 1200, 1445, 9511])
  assert.deepEqual([game.claimed.length, game.gems], [18, 81])
  await page.reload()
  await page.locator('#work [data-cmd="open:win"]').waitFor()
  assert.deepEqual(await state(), game, 'campaign changed after reloading')
  if (includeExhibition) {
    const { playExhibition } = await import('./exhibition.mjs')
    await playExhibition(page)
  }
  const festival = await state()
  await touch('#nav', 'open:store')
  await touch('#panel', 'lights')
  assert.equal((await state()).coins, game.coins - 8000)
  await page.reload()
  await page.locator('#landscape .lights').waitFor({ state: 'attached' })
  assert.equal((await snapshot()).lights, 1)
  assert.equal((await state()).coins, game.coins - 8000)
  console.log('Campaign input total before postgame planting', { taps, clicks })
  await press('open:store', 'roof:2')
  for (const [i, id] of [0, 1, 2, 3, 5, 4, 9, 11, 6, 12, 13, 14].entries()) {
    await press('open:seeds', 'select:' + id, 'plot:' + i, 'plot:' + i)
    for (let n = 0; n < 4; n++) {
      if (!(await page.locator('#bed' + i + ' .growing').count())) break
      await press('plot:' + i)
    }
  }
  await page.locator('#toast:not(.show)').waitFor({ state: 'attached' })
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [430, 932],
  ]) {
    await page.setViewportSize({ width, height })
    assert.equal(await page.locator('.plot.ripe').count(), 12)
    assert.equal(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('button.plot')).every((b) => {
          const r = b.getBoundingClientRect()
          return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        }),
      ),
      true,
    )
    if (width === 390 || width === 320)
      await page.screenshot({
        path: shots + 'garden-' + width + '.png',
        animations: 'disabled',
        scale: 'css',
      })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await touch('#nav', 'open:book')
  await page.screenshot({
    path: shots + 'collection.png',
    animations: 'disabled',
    scale: 'css',
  })
  await press('close', 'open:craft')
  await page.screenshot({ path: shots + 'workshop.png', animations: 'disabled', scale: 'css' })
  await press('close', 'open:orders', 'pin:extra')
  await page.screenshot({ path: shots + 'interior.png', animations: 'disabled', scale: 'css' })
  await press('close')
  await page.reload()
  await page.locator('#plots .ripe').first().waitFor()
  assert.equal(await page.locator('.plot.ripe').count(), 12)
  if (includeLetters) {
    const { playLetters } = await import('./letters.mjs')
    await playLetters(page)
    if (process.argv.includes('--commissions')) {
      const { playCommissions } = await import('./commissions.mjs')
      await playCommissions(page)
    }
  }
  if (includeExhibition) {
    const end = await state()
    assert.deepEqual(end.exhibits, festival.exhibits)
    assert.deepEqual(end.fairPhoto, festival.fairPhoto)
  }
  if (process.argv.includes('--offline')) {
    assert.equal(await page.evaluate(() => navigator.onLine), false)
    const before = await snapshot()
    await page.context().setOffline(false)
    await page.reload()
    await page.locator('#bed0').waitFor()
    assert.deepEqual(await snapshot(), before)
    console.log('Reconnected with the same garden, album and market')
  }
  assert.deepEqual(errors, [])
  console.log('Festival OK', {
    orders: game.orders,
    stage: game.stage,
    coins: game.coins,
    gems: game.gems,
    claims: game.claimed.length,
    taps,
    clicks,
    shot,
  })
} finally {
  await browser.close()
}

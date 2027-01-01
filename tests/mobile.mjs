import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = 'http://127.0.0.1:5212/bloom-haven/'
const browser = await chromium.launch()
const errors = []
const key = 'bloom-haven.v1'
let taps = 0
async function mobile(width, height) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(6000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(url)
  await page.locator('#plots .plot').first().waitFor()
  const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  async function tap(cmd, scope) {
    const container = scope || ((await page.isVisible('#shade')) ? '#panel' : '#home')
    const el = page.locator(container + ' [data-cmd="' + cmd + '"]').first()
    await el.tap()
    taps++
  }
  const snap = async (name) => {
    await page.locator('#toast:not(.show)').waitFor({ state: 'attached' })
    await page.screenshot({
      path: 'docs/screenshots/' + name + '.png',
      animations: 'disabled',
      scale: 'css',
    })
  }
  async function layout(label) {
    const issues = await page.evaluate(() => {
      const issues = []
      const sheet = document.querySelector('#shade:not([hidden]) .sheet')
      const home = document.querySelector('#home')
      if (
        document.body.scrollWidth > innerWidth ||
        home.scrollWidth > home.clientWidth + 1 ||
        sheet?.scrollWidth > sheet?.clientWidth + 1
      )
        issues.push('horizontal overflow')
      const visible = sheet ? document.querySelector('#panel') : home
      const buttons = [...visible.querySelectorAll('button')]
      for (const [i, b] of buttons.entries()) {
        const r = b.getBoundingClientRect(),
          id = b.dataset.cmd
        if (
          r.width < 28 ||
          r.height < 27 ||
          r.x < -0.5 ||
          r.right > innerWidth + 0.5 ||
          (!sheet && (r.y < 0 || r.bottom > innerHeight + 0.5))
        )
          issues.push([id, 'bounds', r.toJSON()])
        if (b.scrollWidth > b.clientWidth + 3 && !b.classList.contains('plot'))
          issues.push([id, 'content', b.scrollWidth, b.clientWidth])
        if (!sheet && !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)))
          issues.push([id, 'blocked'])
        // A covered edge can trigger a different action even when the center works.
        if (!sheet && b.closest('#scene')) {
          for (const other of buttons.slice(i + 1)) {
            const q = other.getBoundingClientRect()
            if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0.5 &&
                Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0.5)
              issues.push([id, 'overlaps', other.dataset.cmd])
          }
        }
      }
      return issues
    })
    if (issues.length) console.log(label, width, height, JSON.stringify(issues))
    assert.deepEqual(issues, [])
    return issues
  }
  return { page, tap, state, snap, layout }
}
async function compactGarden() {
  const { page, tap, state, layout } = await mobile(480, 320)
  const before = (await state()).data
  await layout('compact landscape')
  // Tap the physical center. A locator could pick a different, exposed point.
  const gear = await page.locator('.gearBtn').boundingBox()
  await page.touchscreen.tap(gear.x + gear.width / 2, gear.y + gear.height / 2)
  taps++
  await page.locator('#title').filter({ hasText: '설정' }).waitFor()
  await tap('close')
  assert.deepEqual((await state()).data, before, 'settings watered a bed')
  await tap('open:event')
  await tap('start')
  await layout('compact countdown')
  await page.setViewportSize({ width: 320, height: 480 })
  await page.addStyleTag({ content: ':root{--safeT:30px;--safeB:20px}' })
  await layout('compact portrait with safe areas')
  await tap('open:orders', '#places')
  await tap('close')
  await tap('plot:0')
  await page.reload()
  await page.locator('#bed0 .empty').waitFor()
  assert.equal((await state()).data.game.event.count, 1)
  await page.close()
  console.log('compact settings, countdown, flower shop, harvest and reload ok')
}
async function sizes() {
  await compactGarden()
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ]) {
    const { page, tap, state, snap, layout } = await mobile(w, h)
    await snap('home-' + w)
    await layout('home')
    assert.equal(await page.evaluate(() => navigator.maxTouchPoints > 0), true)
    await tap('plot:0')
    assert.equal((await state()).data.game.stock[0], 1)
    await tap('deliver')
    assert.equal((await state()).data.game.coins, 85)
    await tap('plot:3')
    await tap('plot:3')
    assert.ok((await state()).data.game.plots[3].ready > 1)
    await page.locator('#bed3 .ripe').waitFor()
    await tap('plot:3')
    assert.equal((await state()).data.game.stock[0], 1)
    for (const view of [
      'orders',
      'craft',
      'book',
      'grow',
      'mission',
      'store',
      'settings',
      'seeds',
      'batch',
      'event',
    ]) {
      await tap('open:' + view)
      await layout(view)
      if (w === 390 && ['orders', 'book', 'grow', 'mission', 'seeds'].includes(view)) await snap(view)
      await tap('close')
    }
    await page.addStyleTag({ content: ':root{--safeT:30px;--safeB:20px}' })
    await layout('safe area portrait')
    await page.addStyleTag({ content: ':root{--safeT:0px;--safeB:0px}' })
    await page.setViewportSize({ width: h, height: w })
    await page.waitForTimeout(180)
    if (w === 390) await snap('landscape')
    await layout('landscape')
    await tap('plot:1')
    await tap('plot:2')
    await tap('deliver')
    await page.setViewportSize({ width: w, height: h })
    await page.reload()
    await page.waitForSelector('#bed0')
    assert.equal((await state()).data.game.orders, 2)
    await page.close()
    console.log(w, h, 'touch growth, delivery, rotation, reload ok')
  }
}
async function garden() {
  const { page, tap, state, layout } = await mobile(390, 844)
  const start = taps
  const profile = async () => {
    const saved = await state()
    assert.equal(await page.evaluate((k) => localStorage[k] === localStorage[k + '.backup'], key), true)
    return saved.data
  }
  const resume = async () => {
    const before = await profile()
    await page.reload()
    await page.locator('#bed0 button').waitFor()
    assert.deepEqual(await profile(), before)
  }
  const phase = (name) => page.locator('#bed3 .' + name).waitFor()
  const effects = page.locator('#fx .picked')
  await tap('tend:harvest')
  await effects.waitFor()
  await effects.waitFor({ state: 'detached' })
  for (const cmd of ['deliver', 'open:mission', 'claim:0', 'close', 'open:grow', 'shop', 'close',
    'open:seeds', 'select:2', 'plot:0', 'plot:3']) await tap(cmd)
  const broke = await profile()
  assert.equal(broke.game.coins, 0)
  await tap('plot:5')
  assert.match(await page.locator('#toast').innerText(), /코인이 부족/)
  assert.deepEqual(await profile(), broke)
  await resume()
  await phase('dry')
  await tap('open:seeds')
  await tap('select:0')
  await tap('plot:5')
  assert.equal((await profile()).game.plots[5].crop, 0)

  await tap('plot:3')
  await phase('sprout')
  await resume()
  await phase('bud')
  await layout('bud')
  await phase('opening')
  await phase('ripe')
  assert.deepEqual((await profile()).game.stock, broke.game.stock)
  await tap('plot:3')
  await effects.waitFor()
  await phase('empty')
  await layout('during pluck')
  await effects.waitFor({ state: 'detached' })
  await resume()
  const picked = await profile()
  assert.equal(picked.game.stock[2], 1)
  assert.equal(picked.game.harvested[2], 1)
  assert.equal(picked.motion, true)

  // Respect a system preference changed after the profile was created, then the in-game switch.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap('plot:1')
  assert.equal(await page.locator('#fx > *').count(), 0)
  assert.equal(await page.locator('#plots').evaluate((e) => e.getAnimations({ subtree: true }).length), 0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await tap('open:settings')
  await tap('motion')
  await tap('close')
  await resume()
  await tap('plot:2')
  assert.equal(await page.locator('#fx > *').count(), 0)
  assert.deepEqual((await profile()).game.stock.slice(0, 3), [0, 1, 2])
  await page.close()
  console.log('garden phases, low coins, free retry, pluck, reduced motion and four reloads ok', taps - start)
}
async function journeys() {
  const { page, tap, state, snap, layout } = await mobile(390, 844)
  // Apply the wall-clock change only to the next visit. Never write the game state.
  await page.addInitScript(() => {
    const time = Date.now.bind(Date)
    const offset = Number(sessionStorage.getItem('qa.wall')) || 0
    Date.now = () => time() + offset
  })
  const gap = async (ms) => {
    await page.evaluate((t) => sessionStorage.setItem('qa.wall', String(t)), ms)
    await page.reload()
    await page.locator('#bed0').waitFor()
  }
  const check = async (name) => assert.deepEqual(await layout(name), [])
  const cycle = async (...cmds) => {
    for (const c of cmds) await tap(c)
  }
  await cycle('plot:0', 'deliver', 'open:mission', 'claim:0')
  assert.equal((await state()).data.game.coins, 96)
  assert.ok(await page.locator('#panel [data-cmd="claim:0"]').isDisabled())
  await cycle('close', 'open:grow', 'shop')
  assert.equal((await state()).data.game.shop, 1)
  assert.equal((await state()).data.game.coins, 6)
  await cycle('close', 'open:seeds', 'select:2', 'plot:3', 'plot:3', 'open:settings', 'motion', 'close')
  const live = await state()
  assert.equal(live.data.game.coins, 3)
  await gap(5 * 3600000)
  const resumed = await state()
  assert.equal(resumed.data.game.selected, 2)
  assert.equal(resumed.data.game.shop, 1)
  assert.equal(resumed.data.motion, false)
  assert.equal(resumed.clock.pending, 80)
  await snap('away')
  await cycle('collect')
  assert.equal((await state()).data.game.coins, 83)
  await gap(5 * 3600000)
  assert.equal((await state()).clock.pending, 0)
  assert.equal((await state()).data.game.coins, 83)
  await page.locator('#bed3 .ripe').waitFor()
  await cycle('plot:3', 'open:book', 'open:bag', 'sell:2', 'spend', 'close')
  assert.equal((await state()).data.game.stock[2], 0)
  assert.equal((await state()).data.game.coins, 95)
  await cycle('open:event', 'start')
  await gap(5 * 3600000 + 55000)
  await cycle('open:event')
  assert.match(await page.locator('.sheet').innerText(), /시간이 다 됐어요/)
  await snap('retry')
  await cycle('start', 'open:batch', 'many:0', 'many:2', 'many:1', 'close')
  await page.locator('#bed0 .ripe').waitFor({ timeout: 10000 })
  await cycle('open:batch', 'many:0')
  await page.locator('#panel [data-cmd="finish"]').waitFor()
  assert.equal((await state()).data.game.event.count, 5)
  await gap(5 * 3600000 + 125000)
  await cycle('open:event', 'finish')
  assert.equal((await state()).data.game.wins, 1)
  assert.equal((await state()).data.game.event, null)
  await cycle('close', 'open:mission', 'claim:1', 'claim:23', 'close')
  const earned = (await state()).data.game.gems
  assert.ok(earned >= 6)
  await cycle('open:store', 'roof:1')
  await gap(5 * 3600000 + 125000)
  assert.equal((await state()).data.market.decor, 1)
  assert.equal((await state()).data.game.gems, earned - 6)
  await cycle('open:orders', 'pin:daily')
  const daily = (await state()).clock.day
  await cycle('close')
  // Each day's first order at stage zero requires just two kinds of flowers.
  for (const id of [daily % 3, (daily + 1) % 3]) {
    await cycle('open:seeds', 'select:' + id, 'open:batch', 'many:2', 'many:1', 'close')
    await page.locator('#bed0 .ripe').waitFor({ timeout: 10000 })
    await cycle('open:batch', 'many:0', 'close')
  }
  await cycle('daily:' + daily + ':0', 'open:orders', 'pin:extra', 'close', 'extra')
  assert.equal((await state()).data.game.dailyTotal, 1)
  assert.equal((await state()).data.game.extras, 1)
  await cycle('open:store', 'open:mock')
  await snap('mock')
  const before = (await state()).data.game
  for (const op of ['buy:0', 'ad'])
    for (const result of ['cancel', 'failure']) {
      await cycle(op, result)
      assert.deepEqual((await state()).data.game, before)
    }
  await cycle('buy:0', 'success', 'restore', 'restore')
  assert.equal((await state()).data.game.coins, before.coins + 100)
  assert.equal((await state()).data.game.gems, before.gems + 30)
  for (let i = 0; i < 3; i++) await cycle('ad', 'success')
  assert.ok(await page.locator('#panel [data-cmd="ad"]').isDisabled())
  await check('ad')
  await gap(5 * 3600000 + 125000)
  await cycle('open:store', 'open:mock', 'restore', 'close')
  assert.equal((await state()).data.game.coins, before.coins + 145)
  assert.equal((await state()).data.market.grants.length, 1)
  const earnedGame = (await state()).data
  await gap(1000)
  assert.equal((await state()).clock.warning, true)
  assert.equal((await state()).clock.pending, 0)
  assert.deepEqual((await state()).data, earnedGame)
  await check('clock warning')
  const other = await page.context().newPage()
  other.setDefaultTimeout(5000)
  await other.goto(url)
  await other.locator('[data-cmd="retry"]').waitFor()
  await page.close()
  await other.locator('[data-cmd="retry"]').tap()
  await other.locator('#shade').waitFor({ state: 'hidden' })
  assert.equal(
    await other.evaluate((k) => JSON.parse(localStorage.getItem(k)).data.game.gems, key),
    before.gems + 30,
  )
  await other.close()
  console.log(
    'resume, offline cap, event retry/win, earned gems, daily, repeat, mock, clock rollback, tab lock ok',
  )
}
async function broken() {
  for (const mode of ['one', 'both', 'denied']) {
    const { page, tap, state, layout } = await mobile(320, 568)
    await tap('plot:0')
    const data = (await state()).data
    await page.addInitScript(
      ({ mode, key }) => {
        if (mode === 'denied')
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw new Error('blocked')
            },
          })
        else {
          localStorage.setItem(key, 'broken')
          if (mode === 'both') localStorage.setItem(key + '.backup', 'broken')
        }
      },
      { mode, key },
    )
    await page.reload()
    await page.waitForSelector('#bed0')
    if (mode === 'one') {
      assert.deepEqual((await state()).data, data)
      assert.equal(
        await page.evaluate((k) => localStorage.getItem(k) === localStorage.getItem(k + '.backup'), key),
        true,
      )
    } else {
      await page.waitForSelector('.warning')
      await layout('storage warning')
      await tap('plot:0')
      await tap('deliver')
      assert.match(await page.locator('.balance').innerText(), /85/)
      if (mode === 'both')
        assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), 'broken')
    }
    await page.close()
  }
  console.log('single-mirror recovery, double damage, blocked local storage ok')
}
async function swipeAcrossTick() {
  const { page, tap } = await mobile(568, 320)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: 180, y }],
  })
  const sheet = page.locator('#panel .sheet')
  async function swipe(waitForChange) {
    const original = await sheet.elementHandle()
    await touch('touchStart', 275)
    try {
      for (let y = 265; y >= 215; y -= 10) await touch('touchMove', y)
      await page.waitForFunction(() => document.querySelector('.sheet').scrollTop > 0)
      await waitForChange()
      assert.ok(await original.evaluate(el => el.isConnected), 'the scroll container was replaced')
      const mid = await sheet.evaluate(el => el.scrollTop)
      for (let y = 205; y >= 75; y -= 10) await touch('touchMove', y)
      await page.waitForFunction(top => document.querySelector('.sheet').scrollTop > top + 60, mid)
    } finally {
      await touch('touchEnd')
    }
  }
  for (const cmd of ['quick:harvest', 'deliver', 'deliver', 'plot:0', 'plot:1', 'quick:water', 'open:orders'])
    await tap(cmd)
  assert.equal(await sheet.locator('.next').getAttribute('data-cmd'), 'tend:care')
  await swipe(() => sheet.locator('[data-cmd="tend:harvest"]').waitFor())
  for (const cmd of ['tend:harvest', 'open:event', 'start', 'open:event']) await tap(cmd)
  const time = await sheet.locator('.box p').first().innerText()
  await swipe(() => page.waitForFunction(text => document.querySelector('.sheet .box p').innerText !== text, time))
  for (const cmd of ['close', 'open:batch', 'many:2', 'many:1']) await tap(cmd)
  const quantity = await sheet.locator('.batchQuantity').elementHandle()
  await swipe(() => sheet.locator('[data-cmd="many:0"]:enabled').waitFor())
  assert.ok(await quantity.evaluate(el => el.isConnected))
  assert.match(await sheet.locator('[data-cmd="many:0"]').innerText(), /6송이/)
  await page.close()
  console.log('one continuous swipe across order, challenge and batch updates ok')
}
async function harvestOnCountdown() {
  // Keep the batch panel open while ripening coincides with a challenge timer tick.
  const { page, tap, state } = await mobile(390, 844)
  const now = Date.now()
  await page.clock.install({ time: now })
  await page.clock.pauseAt(now + 1000)
  await page.reload()
  await page.locator('#bed0').waitFor()
  await page.evaluate(() => {
    for (const cmd of ['open:event', 'start', 'open:batch', 'many:0', 'many:2', 'many:1']) {
      document.querySelector('button[data-cmd="' + cmd + '"]').click()
    }
  })
  const harvest = page.locator('[data-cmd="many:0"]')
  assert.ok(await harvest.isDisabled())
  await page.clock.runFor(3400)
  assert.equal(await page.locator('.ripe').count(), 6)
  assert.match(await harvest.innerText(), /6송이/)
  assert.ok(await harvest.isEnabled())
  await page.clock.resume()
  await tap('many:0')
  assert.equal((await state()).data.game.event.count, 5)
  const reward = await page.locator('[data-cmd="finish"]').elementHandle()
  await page.clock.runFor(1200)
  assert.ok(await reward.evaluate(el => el.isConnected), 'the finished challenge kept ticking')
  await tap('finish')
  assert.equal((await state()).data.game.wins, 1)
  await page.close()
  console.log('batch harvest on the same tick as the countdown ok')
}
async function guided() {
  const { page, tap, state, snap, layout } = await mobile(390, 844)
  const tour = async (...steps) => {
    for (const step of steps) await tap(step)
  }
  await tour('plot:0', 'deliver', 'plot:1', 'plot:2', 'deliver', 'open:grow', 'shop', 'close')
  for (let n = 3; n <= 6; n++) {
    await tap('open:orders', '#nav')
    if (n === 4) await snap('planting')
    await tap('plan')
    const dry = (await state()).data.game.plots.filter((p) => p && p.ready === 0)
    assert.equal(dry.length, [3, 3, 4, 4][n - 3])
    await tour('open:batch', 'many:1', 'close')
    await page.locator('.plot.growing').first().waitFor({ state: 'hidden', timeout: 10500 })
    await tour('open:batch', 'many:0', 'close')
    if (n === 4 || n === 6) {
      const recipe = n === 4 ? 15 : 16
      await tour('open:orders', 'recipe:' + recipe, 'craft:' + recipe, 'close')
    }
    await tap('deliver')
    assert.equal((await state()).data.game.orders, n)
  }
  await tour('stage', 'close')
  await layout('second area')
  await page.reload()
  await page.waitForSelector('#bed0')
  assert.equal((await state()).data.game.stage, 1)
  assert.equal((await state()).data.game.shop, 1)
  await tour('open:seeds', 'select:4', 'plot:0', 'plot:0')
  assert.equal((await state()).data.game.plots[0].crop, 4)
  await tap('plot:0')
  await page.reload()
  await page.waitForSelector('#bed0 .growing')
  assert.equal((await state()).data.game.selected, 4)
  await page.close()
  console.log('touch only, order planting, bouquets, first six deliveries and next stage ok')
}
try {
  if (process.argv.includes('--garden')) await garden()
  else if (process.argv.includes('--guided')) await guided()
  else {
    if (!process.argv.includes('--flows')) await sizes()
    if (!process.argv.includes('--sizes')) {
      await garden()
      await journeys()
      await broken()
      await swipeAcrossTick()
      await harvestOnCountdown()
      await guided()
    }
  }
  assert.deepEqual(errors, [])
  console.log('touch validation passed', { taps })
} finally {
  await browser.close()
}

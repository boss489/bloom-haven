// Fresh garden. Only the backup-recovery check writes storage, after leaving the game.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { variants } from '../src/research.ts'
import { postgame } from './letters.mjs'

const base = 'http://127.0.0.1:5212/bloom-haven/'
const key = 'bloom-haven.v1'
const browser = await chromium.launch()
const errors = []
const page = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 320, height: 568 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
  locale: 'ko-KR',
  timezoneId: 'Asia/Seoul',
})
page.setDefaultTimeout(8000)
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const { tap, state, shot, metrics } = postgame(page, 'research')
let tasks = 0, checks = 0, reloads = 0
const control = (cmd) => page.locator('#panel [data-cmd="' + cmd + '"]')
async function inspect() {
  const issues = await page.locator('#panel').evaluate((panel) => {
    const sheet = panel.querySelector('.sheet')
    const errors = []
    if (sheet.scrollWidth > sheet.clientWidth + 1) errors.push('sheet overflow')
    if (sheet.querySelector('.labTrial, .specimen') && sheet.scrollHeight > sheet.clientHeight + 1)
      errors.push(['scroll needed', sheet.scrollHeight, sheet.clientHeight])
    for (const el of panel.querySelectorAll('button')) {
      const r = el.getBoundingClientRect()
      if (r.width < 44 || r.height < 44 || el.scrollWidth > el.clientWidth + 1 ||
          el.scrollHeight > el.clientHeight + 2 || r.left < 0 || r.right > innerWidth + 1)
        errors.push([el.dataset.cmd, r.width, r.height, el.scrollWidth, el.scrollHeight])
      const x = r.left + r.width / 2, y = r.top + r.height / 2
      if (y >= sheet.getBoundingClientRect().top && y < sheet.getBoundingClientRect().bottom - 1 &&
          !el.contains(document.elementFromPoint(x, y))) errors.push(['blocked', el.dataset.cmd])
    }
    return errors
  })
  assert.deepEqual(issues, [])
  checks++
}
async function garden(order) {
  const next = page.locator('#work .next')
  for (let i = 0; i < 70; i++) {
    const cmd = await next.getAttribute('data-cmd')
    assert.match(cmd, /^(tend:|wrap:|plan$|deliver$)/)
    await next.tap()
    tasks++
    if (cmd === 'deliver') break
  }
  assert.equal((await state()).game.orders, order)
}
async function reload(offline) {
  const before = await state()
  const res = await page.reload()
  if (offline) assert.ok(res.fromServiceWorker())
  await page.locator('#bed0').waitFor()
  assert.equal(await page.evaluate(() => navigator.onLine), !offline)
  assert.deepEqual(await state(), before)
  reloads++
}
async function recover() {
  const before = await state()
  assert.ok((await page.goto(base + 'bloom.svg')).fromServiceWorker())
  await page.evaluate((k) => {
    if (localStorage[k] !== localStorage[k + '.backup']) throw Error('unmirrored')
    localStorage.setItem(k, '{')
  }, key)
  assert.ok((await page.goto(base)).fromServiceWorker())
  await page.locator('#bed0').waitFor()
  assert.match(await page.locator('#toast').innerText(), /백업/)
  assert.deepEqual(await state(), before)
  console.log('Damaged primary restored offline. Both mirrors agree.', before.game.research)
}

const solutions = [
  [0, 3, 1], [1, 2, 2], [4, 0, 3], [5, 6, 3], [6, 7, 4], [8, 9, 3],
]
const submitted = []
async function discover(id) {
  const [root, pollen, turn] = solutions[id]
  const before = await state()
  await tap('trial:' + id)
  await inspect()
  await tap('cross')
  assert.match(await page.locator('.labTip').innerText(), /달라요/)
  assert.deepEqual(await state(), before)
  if (id === 0) await shot('failure-320')
  await tap('clue')
  assert.match(await page.locator('.labTip').innerText(), /꽃가루/)
  await tap('root:' + root, 'pollen:' + pollen)
  const dial = page.locator('.labDials span').nth(1)
  if (id === 0) {
    const start = await dial.innerText()
    await tap(...Array(6).fill('rotate'))
    assert.equal(await dial.innerText(), start)
  }
  for (let i = 0; i < turn; i++) {
    await tap('rotate')
    if (i === 0 && id === 1) {
      await reload(true)
      await tap('open:book', 'open:lab')
      assert.match(await control('trial:1').innerText(), /이어서/)
      await tap('trial:1')
      assert.equal(await control('root:1').getAttribute('aria-pressed'), 'true')
      assert.equal(await control('pollen:2').getAttribute('aria-pressed'), 'true')
      assert.match(await page.locator('.labDials').innerText(), /꽃가루 \+1/)
      await shot('resumed')
    }
  }
  await inspect()
  assert.match(await page.locator('.labTip').innerText(), /같아요/)
  if (id === 0 || id === 4 || id === 5) await shot('match-' + id)
  await tap('cross')
  submitted.push({ id, root, pollen, turn })
  const after = await state()
  assert.deepEqual(after.game.research, { album: submitted, drafts: [] })
  assert.equal(await page.locator('.specimen h2').innerText(), variants[id].name)
  await inspect()
  await shot('card-' + id)
  if (id === 0 || id === 5) {
    await tap('trial:' + id, 'root:' + root, 'pollen:' + pollen, ...Array(turn).fill('rotate'), 'cross')
    assert.match(await page.locator('#toast').innerText(), /이미 기록/)
    assert.deepEqual(await state(), after)
  }
  await tap('open:lab')
  await inspect()
  console.log('Discovered', id, variants[id].name, page.viewportSize(), metrics().taps + tasks)
}

try {
  console.log('Chromium', browser.version())
  await page.goto(base)
  await page.locator('#bed0').waitFor()
  assert.ok(await page.evaluate(() => navigator.maxTouchPoints > 0))
  await tap('open:book')
  assert.equal(await control('open:lab').count(), 0)
  assert.equal(await control('open:pots').count(), 0)
  await tap('close')
  for (let i = 1; i <= 6; i++) {
    await garden(i)
    if (i === 3) {
      await page.locator('#nav [data-cmd="open:grow"]').tap()
      tasks++
      await tap('shop', 'close')
    }
  }
  await tap('stage')
  const original = await state()
  assert.equal(original.game.stage, 1)
  assert.ok(!original.game.research)
  await shot('unlock')
  console.log('New game to Wind Hill', tasks, 'garden taps', original.game.coins, 'coins')
  await tap('open:lab')
  assert.equal(await page.locator('.labCard:disabled').count(), 3)
  await shot('first')
  await discover(0)
  const first = await state()
  await tap('specimen:0', 'pot:0')
  assert.equal((await state()).game.potted, 0)
  await shot('garden-pot')
  await reload(false)
  await tap('open:pots')
  await inspect()
  assert.equal(await page.locator('.shelfChoices button:disabled').count(), 5)
  assert.equal(await control('pot:0').getAttribute('aria-pressed'), 'true')
  const locked = await control('pot:1').boundingBox()
  await page.touchscreen.tap(locked.x + locked.width / 2, locked.y + locked.height / 2)
  assert.equal((await state()).game.potted, 0)
  await shot('shelf-locked')
  await tap('open:frames')
  assert.ok(await control('frame:off').isDisabled())
  await tap('open:gifts')
  assert.ok(await control('display:off').isDisabled())
  await tap('open:pots', 'pot:off', 'close:shelf')
  assert.deepEqual(await state(), first)
  assert.equal(await page.locator('#landscape .shelfArt').count(), 0)
  await tap('open:settings', 'open:offline', 'offline:download')
  await page.locator('#network').filter({ hasText: '오프라인 준비 완료' }).waitFor()
  await page.context().setOffline(true)
  await reload(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('open:book', 'open:lab')
  await discover(2)
  assert.ok(await control('trial:4').isDisabled())
  await discover(1)
  assert.equal(await page.locator('.labCard:disabled').count(), 1)
  await page.setViewportSize({ width: 568, height: 320 })
  await discover(4)
  await page.setViewportSize({ width: 320, height: 568 })
  await discover(3)
  await page.setViewportSize({ width: 390, height: 844 })
  await discover(5)
  await shot('complete')
  await tap('open:book', 'open:pots')
  for (const id of [1, 2, 3, 4, 0, 5, 5]) {
    await tap('pot:' + id)
    assert.equal((await state()).game.potted, id)
    assert.equal(await control('pot:' + id).getAttribute('aria-pressed'), 'true')
  }
  await shot('shelf-offline')
  await tap('close:shelf')
  await reload(true)
  await recover()
  assert.equal(await page.locator('#landscape .shelfArt').getAttribute('aria-label'), variants[5].name)
  await tap('open:pots', 'pot:off', 'close')
  await reload(true)
  assert.equal(await page.locator('#landscape .shelfArt').count(), 0)
  await tap('open:book', 'open:lab')
  assert.equal(await page.locator('.labCard.collected').count(), 6)
  for (const [id, v] of variants.entries()) {
    await tap('specimen:' + id)
    assert.equal(await page.locator('.specimen h2').innerText(), v.name)
    await tap('open:lab')
  }
  await tap('open:book')
  assert.equal(await page.locator('.inventory .item').count(), 23)
  await shot('restored-book')
  await tap('close')
  const unchanged = await state()
  delete unchanged.game.research
  assert.deepEqual(unchanged, original)
  await garden(7)
  await reload(true)
  await page.context().setOffline(false)
  await reload(false)
  assert.deepEqual((await state()).game.research.album, submitted)
  assert.deepEqual(errors, [])
  console.log('Order 7 delivered offline. Reconnected.', {
    totalTaps: metrics().taps + tasks + 1, checks, reloads, errors,
  })
} finally {
  await browser.close()
}

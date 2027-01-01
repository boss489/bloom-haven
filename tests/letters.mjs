// Continue a real campaign. Read the mirrors for assertions, play only by touch.
import assert from 'node:assert/strict'
import { crops, neighborOrder, validGame } from '../src/engine.ts'
import { neighbors } from '../src/letters.ts'
import { plan } from '../src/planting.ts'

export function postgame(page, folder) {
  let taps = 0,
    batches = 0,
    checkpoints = 0,
    spent = 0
  const state = async () => {
    const data = await page.evaluate(() => {
      const save = localStorage.getItem('bloom-haven.v1')
      if (save !== localStorage.getItem('bloom-haven.v1.backup')) throw Error('Mirror mismatch')
      return JSON.parse(save).data
    })
    assert.ok(validGame(data.game))
    return data
  }
  async function reload() {
    const before = await state()
    await page.reload()
    await page.locator('#plots button').first().waitFor()
    assert.deepEqual(await state(), before)
    checkpoints++
  }
  async function tap(...steps) {
    for (const cmd of steps) {
      const scope = (await page.isVisible('#shade'))
        ? '#panel'
        : cmd === 'open:orders'
          ? '#nav'
          : '#home'
      await page.locator(scope + ' [data-cmd="' + cmd + '"]').tap()
      taps++
    }
  }
  async function layout() {
    const issues = await page.evaluate(() => {
      const sheet = document.querySelector('#shade:not([hidden]) .sheet')
      const area = sheet || document.querySelector('#home')
      const issues = []
      if (area.scrollWidth > area.clientWidth + 1) issues.push('overflow')
      for (const b of area.querySelectorAll('button')) {
        const r = b.getBoundingClientRect()
        if (r.x < 0 || r.right > innerWidth + 0.5 || b.scrollWidth > b.clientWidth + 3)
          issues.push([b.dataset.cmd, 'width', b.scrollWidth, b.clientWidth])
        if (!sheet && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          issues.push([b.dataset.cmd, 'blocked'])
      }
      return issues
    })
    assert.deepEqual(issues, [])
  }
  async function shot(name) {
    await layout()
    await page.locator('#toast:not(.show)').waitFor({ state: 'attached' })
    await page.screenshot({
      path: 'test-results/' + folder + '/' + name + '.png',
      animations: 'disabled',
      scale: 'css',
    })
  }
  async function grow(order, filtered = false) {
    while (true) {
      const { game } = await state()
      const { seeds, cost } = plan(game, order.needs)
      if (!seeds.length) break
      await tap('plan')
      batches++
      spent += cost
      const planted = (await state()).game
      assert.deepEqual(
        planted.plots.filter(Boolean).map((p) => p.crop),
        seeds,
      )
      assert.equal(planted.coins, game.coins - cost)
      if (!filtered && batches === 1) {
        await reload()
        await tap(
          'open:orders',
          'open:album',
          'route:1',
          'visit:1',
          'pin:daily',
          'pin:extra',
          'open:album',
          'route:0',
          'visit:0',
          'close',
        )
        assert.deepEqual((await state()).game, planted)
      }
      await tap('open:batch', 'many:1', 'close')
      if (batches === 1) await reload()
      if (batches === 4) await shot('watering')
      // The duration can expire between taps. Never plant again on an emptied bed.
      for (const i of seeds.keys()) {
        const bed = page.locator('#bed' + i)
        const r = await bed.boundingBox()
        for (let n = 0; n < 4 && (await bed.locator('.growing').count()); n++) {
          await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
          taps++
        }
      }
      assert.equal(await page.locator('.growing,.dry').count(), 0)
      if (batches === 4) await shot('harvest')
      await tap('open:batch')
      if (await page.locator('[data-cmd="many:0"]').isEnabled()) await tap('many:0')
      await tap('close', 'open:orders')
    }
    if (filtered) {
      await tap('open:craft')
      await layout()
      const recipes = order.needs.filter((n) => n.id >= crops.length)
      assert.equal(await page.locator('[data-cmd^="craft:"]').count(), recipes.length)
    }
    for (const n of order.needs) {
      if (n.id < crops.length) continue
      const have = (await state()).game.stock[n.id]
      if (have >= n.count) continue
      if (!filtered) await tap('recipe:' + n.id)
      for (let i = have; i < n.count; i++) await tap('craft:' + n.id)
      if (!filtered) await tap('open:orders')
      else assert.ok(await page.locator('[data-cmd="craft:' + n.id + '"]').isDisabled())
    }
    if (filtered) await tap('open:orders')
  }
  return {
    state,
    reload,
    layout,
    tap,
    shot,
    grow,
    metrics: () => ({ taps, batches, checkpoints, spent }),
  }
}

export async function playLetters(page) {
  const { state, reload, layout, tap, shot, grow, metrics } = postgame(page, 'letters')
  let paid = 0,
    extraTaps = 0
  const sum = (xs) => xs.reduce((s, n) => s + n, 0)
  const start = await state()
  assert.equal(start.game.orders, 36)
  assert.equal(start.game.letters, undefined)
  assert.equal(start.lights, 1)
  await tap('open:batch', 'many:0', 'close', 'open:orders', 'open:album')
  await shot('neighbors')
  for (const [id, route] of neighbors.entries()) {
    if (id === 1) await page.setViewportSize({ width: 320, height: 568 })
    if (id === 2) await page.setViewportSize({ width: 430, height: 932 })
    if (id === 3) await page.setViewportSize({ width: 390, height: 844 })
    await layout()
    await tap('route:' + id)
    assert.equal(await page.locator('.sheet button:disabled').count(), 2)
    await layout()
    await tap('visit:' + id)
    for (const [step, letter] of route.letters.entries()) {
      const order = neighborOrder((await state()).game, id)
      const command = 'post:' + id + ':' + step
      assert.equal(await page.locator('#panel h3').first().innerText(), order.title)
      assert.equal(await page.locator('[data-cmd="' + command + '"]').isDisabled(), true)
      await layout()
      if (id === 1 && step === 2) await shot('two-batches-320')
      await grow(order)
      if (id === 0 && step === 0) {
        // Deliberately sell the prepared bouquet. Re-open the save, regrow and retry.
        await tap('open:bag', 'sell:15', 'spend', 'close')
        await reload()
        await tap('open:orders')
        assert.equal(await page.locator('[data-cmd="' + command + '"]').isDisabled(), true)
        await grow(order)
      }
      const before = await state()
      assert.equal(before.pin, id)
      if (step === 1) {
        await tap('close')
        await reload()
        await layout()
      }
      await tap(command)
      const after = await state()
      assert.equal(after.game.orders, 36)
      assert.equal(after.game.letters[id], step + 1)
      assert.equal(after.game.coins, before.game.coins + order.coins)
      assert.equal(after.game.gems, before.game.gems + order.gems)
      paid += order.coins
      assert.equal(await page.locator('.letter p').innerText(), letter.reply)
      await layout()
      if (id === 0 && step === 0) {
        await page.locator('.letter summary').tap()
        extraTaps++
        assert.ok((await page.locator('.letter details').innerText()).includes(letter.line))
        await shot('original-request')
        await page.locator('.letter summary').tap()
        extraTaps++
      }
      if (id === 0 || step === 2) await shot('note-' + id + '-' + step)
      if (step === 2) {
        await tap('display:' + id)
        await reload()
        assert.equal((await state()).game.keepsake, id)
        assert.equal(await page.locator('#landscape .keepsake').count(), 1)
        assert.equal(await page.locator('#landscape .lights').count(), 1)
        await layout()
        if (id === 0 || id === 1 || id === 7) await shot('garden-' + id)
        if (id === 1) {
          await page.setViewportSize({ width: 568, height: 320 })
          await shot('landscape')
          await tap('open:album', 'route:1', 'note:1:2')
          await shot('note-landscape')
          await tap('close')
        }
        await tap('open:album')
      } else await tap('visit:' + id)
    }
    console.log('Collected', route.title, (await state()).game.letters.join(','))
  }
  assert.equal(await page.locator('.neighbor.done').count(), 8)
  await shot('complete')
  const complete = await state()
  await page.setViewportSize({ width: 320, height: 568 })
  for (const [id, route] of neighbors.entries()) {
    await tap('route:' + id)
    assert.equal(await page.locator('button .postcard').count(), 3)
    await layout()
    if (id === 0) await shot('chapters')
    for (const [step, letter] of route.letters.entries()) {
      await tap('note:' + id + ':' + step)
      assert.equal(await page.locator('.letter p').innerText(), letter.reply)
      await tap('route:' + id)
    }
    await tap('open:album')
  }
  assert.deepEqual(await state(), complete)
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('route:7', 'display:off')
  await reload()
  assert.equal(await page.locator('#landscape .keepsake').count(), 0)
  await tap('open:book', 'open:album', 'route:7', 'display:7', 'open:win', 'open:album')
  assert.deepEqual(await state(), complete)
  assert.deepEqual(complete.market, start.market)
  assert.deepEqual(
    [complete.market.receipts.length, complete.market.grants.length, complete.market.ads],
    [0, 0, 0],
  )
  assert.deepEqual(complete.game.claimed, start.game.claimed)
  // A separate profile with just the backup must keep all receipts and the lawn.
  const storageState = await page.context().storageState()
  storageState.origins[0].localStorage.find((item) => item.name === 'bloom-haven.v1').value = '{'
  const recovered = await page.context().browser().newPage({
    storageState,
    isMobile: true,
    hasTouch: true,
    viewport: page.viewportSize(),
  })
  const errors = []
  recovered.on('pageerror', (e) => errors.push(e.message))
  recovered.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await recovered.goto(page.url())
  await recovered.locator('#landscape .keepsake').waitFor()
  await recovered.locator('#work [data-cmd="open:album"]').tap()
  extraTaps++
  assert.equal(await recovered.locator('.neighbor.done').count(), 8)
  const copies = await recovered.evaluate(() =>
    ['bloom-haven.v1', 'bloom-haven.v1.backup'].map((k) => JSON.parse(localStorage.getItem(k)).data),
  )
  assert.deepEqual(copies, [complete, complete])
  assert.deepEqual(errors, [])
  await recovered.close()
  const game = complete.game
  console.log('Letters OK', {
    ...metrics(),
    taps: metrics().taps + extraTaps,
    paid,
    coins: game.coins,
    gems: game.gems,
    harvested: sum(game.harvested) - sum(start.game.harvested),
    crafted: sum(game.crafted) - sum(start.game.crafted),
  })
}

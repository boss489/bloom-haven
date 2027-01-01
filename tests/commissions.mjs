// Continue the campaign and postcard run. No injected stock or clock changes.
import assert from 'node:assert/strict'
import { commission, sellPrice } from '../src/engine.ts'
import { photos } from '../src/commissions.ts'
import { postgame } from './letters.mjs'

export async function playCommissions(page) {
  const { state, reload, layout, tap, shot, grow, metrics } = postgame(page, 'commissions')
  const sum = (xs) => xs.reduce((a, b) => a + b, 0)
  const start = await state()
  assert.equal(start.game.orders, 36)
  assert.deepEqual(start.game.letters, Array(8).fill(3))
  assert.equal(start.game.photos, undefined)
  assert.equal(start.game.keepsake, 7)
  let paid = 0
  await tap('open:studio')
  assert.equal(await page.locator('.session').count(), 4)
  await shot('start')
  const route = [0, 8, 3, 5, 6, 1, 2, 4, 7, 9, ...Array.from({ length: 14 }, (_, i) => 23 - i)]
  for (const [step, id] of route.entries()) {
    if (step === 1) await page.setViewportSize({ width: 320, height: 568 })
    if (step === 4) await page.setViewportSize({ width: 430, height: 932 })
    if (step === 6) await page.setViewportSize({ width: 390, height: 844 })
    const shotData = photos[id]
    const order = commission((await state()).game, id)
    await tap('pair:' + shotData.pair)
    await layout()
    if (!step) {
      await shot('options')
      await tap('choose:1', 'pair:0')
      assert.deepEqual((await state()).pin, { photo: 1 })
    }
    await tap('choose:' + id)
    assert.deepEqual((await state()).pin, { photo: id })
    await layout()
    assert.ok(await page.locator('#panel [data-cmd="photo:' + id + '"]').isDisabled())
    if (!step) {
      await shot('order')
      await tap('open:craft')
      await shot('shortage')
      await tap('open:all')
      assert.equal(await page.locator('[data-cmd^="craft:"]').count(), 8)
      await tap('open:craft')
    }
    await grow(order, true)
    if (!step) {
      // Leave the ready bouquets in stock, grow one spare tulip, and try to
      // divert both loose daisies into another spring bouquet.
      await tap('close', 'open:seeds', 'select:1', 'plot:0', 'plot:0')
      await page.locator('#bed0 .ripe').waitFor()
      await tap('plot:0', 'open:craft')
      await shot('prepared')
      await tap('open:all', 'craft:15')
      const before = await state()
      await shot('use-reserved')
      await tap('keep')
      assert.deepEqual(await state(), before)
      await tap('craft:15', 'spend', 'close', 'open:book', 'open:bag')
      assert.equal((await state()).game.stock[15], 2)
      await shot('surplus')
      await tap('sell:15')
      const one = await state()
      assert.equal(one.game.stock[15], 1)
      await tap('sell:15')
      await shot('sell-reserved')
      await tap('keep')
      assert.deepEqual(await state(), one)
      await tap('sell:15')
      await reload()
      assert.deepEqual(await state(), one)
      await tap('open:book', 'open:bag', 'sell:15', 'spend', 'close')
      await reload()
      const sold = await state()
      assert.equal(sold.game.stock[15], 0)
      assert.equal(sold.game.coins, before.game.coins + 2 * sellPrice(before.game, 15))
      await tap('open:orders')
      assert.ok(await page.locator('#panel [data-cmd="photo:0"]').isDisabled())
      await grow(order, true)
    }
    if (step % 3 === 0) {
      await reload()
      await layout()
      if (step === 0) await shot('garden')
    }
    const before = await state()
    await tap('photo:' + id)
    const after = await state()
    assert.deepEqual(after.game.photos, route.slice(0, step + 1))
    assert.equal(after.game.coins, before.game.coins + order.coins)
    assert.equal(after.game.gems, before.game.gems + order.gems)
    assert.equal(await page.locator('.print p').innerText(), shotData.caption)
    assert.equal(await page.locator('.print .photo').count(), 1)
    paid += order.coins
    await layout()
    if (step === 0 || step === 1 || step === 23) await shot('photo-' + id)
    if (step === 0) {
      await tap('pair:4')
      assert.equal(await page.locator('[data-cmd^="choose:"]').count(), 2)
      await tap('open:studio')
      assert.equal(await page.locator('[data-cmd="pair:5"]').count(), 0)
    } else await tap('open:studio')
    assert.equal(await page.locator('.print .photo').count(), step >= 4 ? 1 : 0)
    if (step === 4) await shot('group')
    console.log('Photograph', step + 1, id, order.title, after.game.coins)
  }
  await reload()
  const final = await state()
  await tap('open:book', 'open:studio')
  assert.equal(await page.locator('.session.done').count(), 12)
  await shot('complete')
  await page.setViewportSize({ width: 568, height: 320 })
  await tap('pair:11')
  await shot('landscape')
  await tap('open:studio')
  await page.setViewportSize({ width: 320, height: 568 })
  for (const [id, photo] of photos.entries()) {
    await tap('pair:' + photo.pair, 'print:' + id)
    assert.equal(await page.locator('.print p').innerText(), photo.caption)
    await tap('open:studio')
  }
  await tap('open:album')
  assert.equal(await page.locator('.neighbor.done').count(), 8)
  assert.deepEqual(await state(), final)
  assert.deepEqual(final.market, start.market)
  assert.equal(final.game.orders, 36)
  assert.deepEqual(final.game.letters, start.game.letters)
  assert.deepEqual(final.game.claimed, start.game.claimed)
  assert.equal(final.game.keepsake, start.game.keepsake)
  assert.equal(final.game.gems, start.game.gems + 40)
  console.log('Commissions OK', {
    ...metrics(),
    extraTulipCost: 2,
    paid,
    coins: final.game.coins,
    gems: final.game.gems,
    harvested: sum(final.game.harvested) - sum(start.game.harvested),
    crafted: sum(final.game.crafted) - sum(start.game.crafted),
  })
}

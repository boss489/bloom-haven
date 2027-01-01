// Continue a real festival by touch. Never inject a save, crop, clock or solution.
import assert from 'node:assert/strict'
import { postgame } from './letters.mjs'

export async function playExhibition(page) {
  const { tap, state, reload, layout, shot, metrics } = postgame(page, 'exhibition')
  const start = await state()
  assert.equal(start.game.orders, 36)
  assert.equal(start.game.exhibits, undefined)
  const submit = page.locator('#panel [data-cmd="exhibit"]')
  const gallery = 'open:gallery'
  const enter = async (...steps) => tap('open:craft', gallery, ...steps)
  const fill = async (flowers) => tap(...flowers.map((id) => 'stem:' + id))
  const first = async () => (await state()).game.exhibits[0]
  // This also earns three ribbons but leaves dahlia out of the market.
  const withoutDahlia = [4, 2, 7, 10, 2]
  const gold = [
    [0, 6, 0, 1, 2],
    [4, 0, 7, 7, 10],
    [5, 9, 13, 8, 3],
    [0, 0, 2, 9, 3],
    [4, 2, 11, 4, 2],
    [0, 13, 3, 5, 12],
    [1, 4, 1, 12, 1],
    [5, 7, 14, 7, 5],
  ]
  // A pinned commission must not be displaced, delivered or consumed.
  await tap('open:win', gallery, 'open:craft', 'open:orders', 'open:studio', 'pair:0', 'choose:0')
  await tap('open:craft')
  await shot('pinned-workshop')
  await tap(gallery)
  assert.equal(await page.locator('.displayCard').count(), 8)
  await shot('market')
  await tap('design:0')
  await shot('empty')
  assert.ok(await submit.isDisabled())
  await tap('slot:2', 'stem:7', 'stem:7', 'stem:1')
  assert.deepEqual((await first()).draft, [7, 1, 7, null, null])
  await reload()
  await enter('design:0')
  await fill([1, 2])
  assert.ok(await submit.isDisabled())
  assert.match(await submit.innerText(), /2잎/)
  await shot('over-budget')
  await tap('slot:2', 'removeStem', 'stem:0')
  assert.ok(await submit.isEnabled())
  await tap('clearDraft')
  await fill([0, 0, 6, 6, 6])
  assert.ok(await submit.isDisabled())
  assert.match(await submit.innerText(), /3가지 색/)
  await tap('slot:4', 'stem:2', 'exhibit')
  assert.match(await page.locator('.exhibited').innerText(), /이번 전시 1개 · 최고 1개/)
  await shot('first')
  await tap('design:0', 'slot:1', 'slot:2', 'slot:3', 'stem:1')
  assert.deepEqual((await first()).draft, gold[0])
  await shot('ready')
  await tap('exhibit')
  const high = await state()
  assert.deepEqual((await first()).best, gold[0])
  await tap('design:0', 'exhibit')
  assert.deepEqual(await state(), high)
  await tap('design:0', 'slot:0', 'slot:1', 'exhibit')
  assert.match(await page.locator('.exhibited').innerText(), /이번 전시 2개 · 최고 3개/)
  await shot('lower')
  await reload()
  await enter('viewwork:0', 'design:0', 'clearDraft', 'restoreShown')
  assert.deepEqual((await first()).draft, [6, 0, 0, 1, 2])
  await tap('restoreBest', 'exhibit', gallery)
  assert.deepEqual(await state(), high)

  for (let id = 1; id < gold.length; id++) {
    if (id === 1) await page.setViewportSize({ width: 320, height: 568 })
    if (id === 3) await page.setViewportSize({ width: 430, height: 932 })
    if (id === 5) await page.setViewportSize({ width: 568, height: 320 })
    if (id === 7) await page.setViewportSize({ width: 390, height: 844 })
    await tap('design:' + id)
    await fill(id === 4 ? withoutDahlia : gold[id])
    await layout()
    assert.match(await submit.innerText(), /리본 3개/)
    if ([2, 5, 7].includes(id)) await shot('stand-' + id)
    await tap('exhibit')
    assert.equal(await page.locator('.exhibited .marketArt').count(), 1)
    if (id === 7) await shot('final')
    await tap(gallery)
  }
  await reload()
  await enter()
  assert.equal((await state()).game.fairPhoto, undefined)
  assert.match(await page.locator('.photoGoal').innerText(), /14\/15.*달리아/s)
  await shot('one-left')
  await tap('viewwork:4', 'design:4', 'slot:2', 'stem:11', 'slot:3', 'stem:4')
  assert.match(await page.locator('.photoGoal').innerText(), /기념사진 완성/)
  await tap('exhibit', 'open:fairPhoto')
  assert.deepEqual((await state()).game.fairPhoto, gold)
  await shot('souvenir')
  await tap(gallery, 'viewwork:4', 'design:4', 'restoreBest', 'exhibit')
  assert.deepEqual((await state()).game.exhibits[4].shown, withoutDahlia)
  await reload()
  await enter('open:fairPhoto')
  assert.deepEqual((await state()).game.fairPhoto, gold)
  assert.equal(await page.locator('.fair .marketArt').count(), 8)
  await tap(
    gallery,
    'viewwork:4',
    'design:4',
    'slot:2',
    'stem:11',
    'slot:3',
    'stem:4',
    'exhibit',
    gallery,
  )
  await shot('complete')
  assert.equal(await page.locator('.stall .marketArt').count(), 8)
  assert.match(await page.locator('.sheet').innerText(), /전시 8\/8 · 최고 리본 24\/24/)
  assert.deepEqual((await state()).pin, { photo: 0 })
  for (const id of gold.keys()) await tap('viewwork:' + id, gallery)
  await tap('open:craft', 'open:orders', 'pin:deliver', 'close')
  const complete = await state()
  assert.deepEqual(
    complete.game.exhibits,
    gold.map((shown, id) => ({ id, draft: shown, shown, best: id === 4 ? withoutDahlia : shown })),
  )
  assert.deepEqual(complete, {
    ...start,
    game: { ...start.game, exhibits: complete.game.exhibits, fairPhoto: gold },
  })
  console.log(
    'Exhibition OK · 8 displays, 24 ribbons, 15-flower photo, 1/3/3/2/3 replay, unchanged profile outside the exhibition',
    metrics(),
  )
}

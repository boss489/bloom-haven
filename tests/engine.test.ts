import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  bouquets,
  crops,
  commission,
  daily,
  dailyProgress,
  eventInfo,
  extra,
  gameForPlay,
  gameForSave,
  growSeconds,
  missions,
  newGame,
  neighborOrder,
  ownsGift,
  received,
  sellPrice,
  stages,
  story,
  upgrades,
  validGame,
} from '../src/engine.ts'
import { emptyDraft, record, type Draft } from '../src/exhibition.ts'
import { pairs, photos } from '../src/commissions.ts'
import { basketQuote, ownsWindmill } from '../src/exchange.ts'
import { neighbors } from '../src/letters.ts'
import type { Action, Game, Need } from '../src/engine.ts'

const start = 1_800_000_000_000
const total = (ns: number[]) => ns.reduce((s, n) => s + n, 0)

// Reject invalid actions before spending coins, ingredients or one-shot flags.
function refused(g: Game, a: Action, now = start, day = 100) {
  const old = structuredClone(g)
  assert.throws(() => act(g, a, now, day))
  assert.deepEqual(g, old)
}

function run(passive = false) {
  const g = newGame()
  let now = start,
    day = 100,
    actions = 0,
    seedCosts = 0,
    gateCosts = 0
  let minCoins = g.coins
  function play(type: Action['type'], id?: number) {
    if (type === 'plot' && !g.plots[id!]) seedCosts += crops[g.selected].cost
    if (type === 'shop' || type === 'land' || type === 'greenhouse' || type === 'stage') {
      gateCosts += upgrades(g).find((o) => o.type === type)!.cost
    }
    const action: Action =
      type === 'daily' ? { type, day, step: dailyProgress(g, day) } : ({ type, id } as Action)
    act(g, action, now, day)
    minCoins = Math.min(minCoins, g.coins)
    actions++
    now += 120
    assert.ok(validGame(g), 'invalid save after ' + type + ' ' + (id ?? ''))
  }
  function flower(id: number) {
    if (g.selected !== id) play('select', id)
    const slot = g.plots.indexOf(null)
    assert.ok(slot >= 0)
    play('plot', slot)
    play('plot', slot)
    if (passive) now = g.plots[slot]!.ready
    for (let i = 0; g.plots[slot]!.ready > now; i++) {
      assert.ok(i < 4)
      play('plot', slot)
    }
    play('plot', slot)
  }
  function gather(needs: Need[]) {
    for (const n of needs) {
      while (g.stock[n.id] < n.count) {
        if (n.id < crops.length) flower(n.id)
        else {
          gather(bouquets[n.id - crops.length].needs)
          play('craft', n.id)
        }
      }
    }
  }
  function claimAll() {
    for (const m of missions(g)) {
      if (m.count >= m.target && !g.claimed.includes(m.id)) play('claim', m.id)
    }
  }
  function campaign() {
    play('plot', 0)
    play('plot', 1)
    play('plot', 2)
    play('plot', 4)
    now += 3000
    play('plot', 4)
    const regions = []
    const visitors = new Set<string>()
    const requests = new Set<string>()
    for (let chapter = 0; chapter < stages.length; chapter++) {
      assert.equal(g.stage, chapter)
      for (let i = 0; i < 6; i++) {
        const order = story(g)!
        visitors.add(order.customer)
        requests.add(order.title)
        gather(order.needs)
        play('deliver')
        claimAll()
      }
      assert.equal(story(g), null)
      refused(g, { type: 'deliver' })
      if (chapter < stages.length - 1) {
        for (const option of upgrades(g)) {
          if (option.type !== 'stage' && !option.locked && !option.max) play(option.type)
        }
        play('stage')
      }
      regions.push(g.coins)
    }
    assert.equal(visitors.size, 8)
    assert.equal(requests.size, 36)
    return { actions, minCoins, regions, seedCosts, gateCosts }
  }
  return {
    g,
    play,
    flower,
    gather,
    claimAll,
    campaign,
    nextDay: () => day++,
    day: () => day,
    now: () => now,
  }
}

test('36 story orders, 5 area gates, 8 facility upgrades and 23 discoveries on story and mission income alone', (t) => {
  const { g, campaign } = run()
  const results = campaign()
  assert.ok(results.minCoins >= 0)
  assert.deepEqual([g.stage, g.shop, g.greenhouse, g.plots.length], [5, 3, 3, 12])
  assert.deepEqual([g.orders, g.dailyTotal, g.extras, g.wins], [36, 0, 0, 0])
  assert.equal(g.harvested.filter(Boolean).length, 15)
  assert.equal(g.crafted.filter(Boolean).length, 8)
  assert.ok(g.gems >= 30)
  for (const option of upgrades(g)) {
    assert.ok(option.max)
    refused(g, { type: option.type })
  }
  t.diagnostic(
    JSON.stringify({
      ...results,
      coins: g.coins,
      gems: g.gems,
      harvested: total(g.harvested),
      crafted: total(g.crafted),
      claims: g.claimed.length,
    }),
  )
})

test('all 50 goals with 7 daily rolls, 50 repeat deliveries, 30 harvest events and full mastery', (t) => {
  const { g, campaign, play, gather, flower, claimAll, nextDay, day, now } = run()
  campaign()
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 3; j++) {
      assert.equal(dailyProgress(g, day()), j)
      gather(daily(g, day())!.needs)
      play('daily')
    }
    assert.equal(daily(g, day()), null)
    refused(g, { type: 'daily', day: day(), step: 2 }, now(), day())
    refused(g, { type: 'daily', day: day() - 1, step: 0 }, now(), day() - 1)
    nextDay()
  }
  for (let i = 0; i < 50; i++) {
    gather(extra(g).needs)
    play('extra')
  }
  for (let i = 0; i < 30; i++) {
    play('start')
    const { crop, target } = eventInfo(g, now())
    for (let j = 0; j < target; j++) flower(crop)
    assert.equal(eventInfo(g, now()).status, 'won')
    play('finish')
  }
  while (total(g.crafted) < 120) {
    gather(bouquets[0].needs)
    play('craft', crops.length)
  }
  for (const id of crops.keys()) while (g.harvested[id] < 100) flower(id)
  claimAll()
  assert.equal(g.claimed.length, 50)
  assert.equal(g.claimed.length, missions(g).length)
  for (const id of g.claimed) refused(g, { type: 'claim', id })
  assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  t.diagnostic(
    JSON.stringify({
      wins: g.wins,
      harvested: total(g.harvested),
      crafted: total(g.crafted),
      dailies: g.dailyTotal,
      extras: g.extras,
      claims: g.claimed.length,
    }),
  )
})

test('the garden is always recoverable with free daisy seeds and no coins', () => {
  const g = newGame()
  g.coins = 0
  act(g, { type: 'select', id: 1 }, start, 1)
  refused(g, { type: 'plot', id: 3 })
  act(g, { type: 'select', id: 0 }, start, 1)
  for (const id of [3, 5]) act(g, { type: 'plot', id }, start, 1)
  assert.ok(g.plots.every(Boolean))
  const watered = start + 600_000
  act(g, { type: 'plot', id: 3 }, watered, 1)
  assert.equal(g.plots[3]!.ready, watered + 3000)
  act(g, { type: 'plot', id: 3 }, watered + 3000, 1)
  assert.equal(g.stock[0], 1)
  act(g, { type: 'sell', id: 0 }, watered + 3001, 1)
  assert.equal(g.coins, 5)
  refused(g, { type: 'sell', id: 0 })
  assert.ok(validGame(g))
})

test('missing ingredients, locks, insufficient funds, unknown items and duplicates never mutate state', () => {
  const g = newGame()
  for (const type of ['shop', 'greenhouse', 'land', 'stage', 'deliver', 'finish'] as const)
    refused(g, { type })
  for (const type of ['plot', 'select', 'craft', 'claim', 'sell'] as const) {
    for (const id of [-1, NaN, 0.5, 12345]) refused(g, { type, id })
  }
  refused(g, { type: 'select', id: 3 })
  refused(g, { type: 'craft', id: 1 })
  refused(g, { type: 'claim', id: 0 })
  act(g, { type: 'plot', id: 0 }, start, 1)
  act(g, { type: 'claim', id: 0 }, start, 1)
  refused(g, { type: 'claim', id: 0 })
  act(g, { type: 'plot', id: 4 }, start, 1)
  act(g, { type: 'plot', id: 4 }, start + 3000, 1)
  refused(g, { type: 'craft', id: 15 })
  act(g, { type: 'plot', id: 1 }, start + 3000, 1)
  act(g, { type: 'craft', id: 15 }, start + 3000, 1)
  refused(g, { type: 'craft', id: 15 })
  assert.deepEqual(g.stock.slice(0, 3), [0, 0, 0])
  assert.equal(g.stock[15], 1)
  act(g, { type: 'sell', id: 15 }, start + 3000, 1)
  assert.equal(g.coins, 60 + 11 + sellPrice(g, 15))
  assert.equal(g.stock[15], 0)
  assert.ok(validGame(g))
})

test('failed harvest round is retryable, deadline is exclusive, victory survives reload until claimed once', () => {
  let g = newGame()
  act(g, { type: 'start' }, start, 1)
  refused(g, { type: 'start' })
  const end = g.event!.end
  act(g, { type: 'plot', id: 0 }, end, 1)
  assert.equal(g.event!.count, 0)
  assert.equal(eventInfo(g, end).status, 'failed')
  refused(g, { type: 'finish' }, end)
  act(g, { type: 'start' }, end, 1)
  for (let i = 0; i < 5; i++) {
    for (const ms of [0, 10, 3010]) act(g, { type: 'plot', id: 3 }, end + 4000 * i + ms, 1)
  }
  g = JSON.parse(JSON.stringify(g))
  assert.ok(validGame(g))
  const late = end + 90_000
  assert.equal(eventInfo(g, late).status, 'won')
  refused(g, { type: 'start' }, late)
  act(g, { type: 'finish' }, late, 1)
  assert.deepEqual([g.coins, g.gems, g.wins], [100, 1, 1])
  refused(g, { type: 'finish' }, late)
})

test('all crops yield positive margins and all bouquets sell above the bundled flowers at every shop level', () => {
  const g = newGame()
  for (g.shop = 0; g.shop < 4; g.shop++) {
    for (const [id, crop] of crops.entries()) assert.ok(sellPrice(g, id) > crop.cost)
    for (const [i, recipe] of bouquets.entries()) {
      const revenue = recipe.needs.reduce(
        (n, ingredient) => n + sellPrice(g, ingredient.id) * ingredient.count,
        0,
      )
      assert.ok(sellPrice(g, i + crops.length) > revenue)
      assert.ok(recipe.needs.every((n) => crops[n.id].stage <= recipe.stage))
    }
  }
  g.greenhouse = 3
  assert.equal(growSeconds(g, 14), 50)
})

test('reject impossible production, malformed flags, corrupt clocks, invalid locks and forged mission claims', () => {
  const g = newGame()
  const bad = [
    null,
    0,
    {},
    { ...g, coins: NaN },
    { ...g, gems: -1 },
    { ...g, stock: [] },
    { ...g, plots: [null] },
    { ...g, dailyCount: 4 },
    { ...g, claimed: [0] },
    { ...g, claimed: [1, 1] },
    { ...g, orders: 1 },
    { ...g, selected: 14 },
    { ...g, greenhouse: 3 },
    { ...g, stage: 4 },
    { ...g, claimed: [9999] },
    { ...g, event: { start, end: start + 50000, count: 5, crop: 0, target: 5 } },
    { ...g, plots: [{ crop: 0, ready: -10 }, ...g.plots.slice(1)] },
    { ...g, harvested: Array(15).fill(100) },
    { ...g, stock: Array(23).fill(1) },
  ]
  for (const state of bad) assert.equal(validGame(state), false)
})

test('letting all flowers grow without care taps also reaches the same ending', () => {
  const passive = run(true)
  const active = run()
  const wait = passive.campaign()
  const tend = active.campaign()
  assert.ok(wait.actions < tend.actions)
  assert.ok(passive.now() > active.now())
  assert.deepEqual(passive.g, active.g)
})

test('all daily and regular order variants request unlocked items and pay more than individual sales', () => {
  const g = newGame()
  const products = [...crops, ...bouquets]
  for (const stage of stages.keys()) {
    g.stage = stage
    const check = (order: NonNullable<ReturnType<typeof daily>>) => {
      const needs = order.needs
      assert.equal(new Set(needs.map((n) => n.id)).size, needs.length)
      assert.ok(needs.every((n) => n.count > 0 && products[n.id].stage <= g.stage))
      assert.ok(order.coins > total(needs.map((n) => n.count * sellPrice(g, n.id))))
    }
    for (let day = 0; day < 365; day++) {
      g.dailyDay = day
      for (g.dailyCount = 0; g.dailyCount < 3; g.dailyCount++) check(daily(g, day)!)
      g.extras = day
      check(extra(g))
    }
  }
})

test('daily flower pairs rotate evenly through unlocked crops with minimal overlap', () => {
  for (const stage of stages.keys()) {
    const g = { ...newGame(), stage, dailyStage: stage }
    const size = crops.filter((c) => c.stage <= stage).length
    const titles = [new Set(), new Set(), new Set()]
    const demand = Array(size).fill(0)
    for (let day = 0; day < 365; day++) {
      g.dailyDay = day
      const flowers = new Set<number>()
      for (let step = 0; step < 3; step++) {
        g.dailyCount = step
        const order = daily(g, day)!
        titles[step].add(order.title)
        const value = total(order.needs.map((n) => n.count * sellPrice(g, n.id)))
        assert.equal(order.coins, Math.ceil(1.25 * value) + 30 + 12 * stage)
        assert.equal(order.gems, step + 1)
        if (step === 2) continue
        assert.equal(order.needs.length, 2)
        for (const { id, count } of order.needs) {
          assert.ok(id < size)
          flowers.add(id)
          if (day < size) demand[id] += count
        }
      }
      assert.equal(flowers.size, Math.min(4, size))
    }
    assert.deepEqual(titles.map((t) => t.size), [3, 3, 3])
    assert.deepEqual(demand, Array(size).fill(7 + 2 * stage))
  }
})

test('daily retry pays once, preserves legacy requests and rejects stale taps even with stock', () => {
  const { g, play, gather, now, day } = run()
  const first = { type: 'daily', day: day(), step: 0 } as const
  refused(g, first, now(), day())
  gather(daily(g, day())!.needs)
  refused(g, { ...first, day: day() - 1 }, now(), day())
  play('daily')
  const second = daily(g, day())!
  assert.equal(g.dailyStage, 0)
  assert.deepEqual(daily({ ...g, stage: 1 }, day()), second)
  assert.deepEqual(daily(JSON.parse(JSON.stringify(g)), day()), second)
  assert.equal(validGame({ ...g, dailyStage: 1 }), false)
  const legacy = structuredClone(g)
  delete legacy.dailyStage
  assert.ok(validGame(legacy))
  assert.deepEqual(daily(legacy, day())!.needs, [
    { id: (day() + 1) % 3, count: 2 },
    { id: (day() + 2) % 3, count: 2 },
  ])
  const retry = { ...first, step: 1 }
  refused(g, retry, now(), day())
  gather(second.needs)
  refused(g, first, now(), day())
  const before = structuredClone(g)
  play('daily')
  assert.equal(g.dailyStage, undefined)
  assert.equal(g.coins, before.coins + second.coins)
  assert.deepEqual([g.dailyTotal, g.dailyCount, g.gems], [2, 2, 3])
  for (const { id, count } of second.needs) before.stock[id] -= count
  assert.deepEqual(g.stock, before.stock)
  gather(daily(g, day())!.needs)
  refused(g, retry, now(), day())
  play('daily')
  assert.deepEqual([g.dailyTotal, g.dailyCount, g.gems], [3, 3, 6])
  refused(g, { ...first, step: 2 }, now(), day())
})

test('the album unlocks only at the original ending and old v1 saves require no new fields', () => {
  const { g, campaign, gather } = run()
  const request = { type: 'post', id: 0, step: 0 } as const
  assert.equal(neighborOrder(g, 0), null)
  refused(g, request)
  refused(g, { type: 'display', id: 0 })
  assert.equal(validGame({ ...g, letters: neighbors.map(() => 0) }), false)
  campaign()
  assert.equal('letters' in g || 'keepsake' in g, false)
  assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  assert.equal(story(g), null)
  const first = neighborOrder(g, 0)!
  refused(g, request)
  gather(first.needs)
  const unfinished = { ...g, orders: 35, claimed: [] }
  assert.ok(validGame(unfinished))
  refused(unfinished, request)
  for (const id of [-1, 8, 1.25, NaN]) {
    assert.equal(neighborOrder(g, id), null)
    refused(g, { ...request, id })
    refused(g, { type: 'display', id })
  }
  refused(g, { ...request, step: 1 })
  refused(g, { ...request, step: -1 })
  refused(g, { type: 'display', id: 0 })
})

test('saved letters account for exact stock spent and a stale delivery cannot consume the next order', () => {
  const { g, campaign, gather } = run()
  campaign()
  const action = { type: 'post', id: 0, step: 0 } as const
  const first = neighborOrder(g, 0)!
  const forged = neighbors.map((_, id) => (id === 0 ? 1 : 0))
  assert.equal(validGame({ ...g, letters: forged }), false)
  gather(first.needs)
  const originalStock = g.stock.slice()
  act(g, action, start, 1)
  assert.ok(validGame(g))
  for (const { id } of first.needs) {
    const stock = g.stock.slice()
    stock[id] = originalStock[id]
    assert.equal(validGame({ ...g, stock }), false)
  }
  for (const letters of [
    null,
    [],
    {},
    [1],
    [...forged, 0],
    ...[-1, 0.5, 4, '1', null].map((n) => [n, ...forged.slice(1)]),
  ])
    assert.equal(validGame({ ...g, letters }), false)
  assert.equal(validGame({ ...g, keepsake: 0 }), false)
  gather(neighborOrder(g, 0)!.needs)
  const restored = JSON.parse(JSON.stringify(g))
  refused(restored, action)
  refused(restored, { type: 'display', id: 0 })
  act(restored, { ...action, step: 1 }, start, 999)
  assert.equal(received(restored, 0), 2)
  assert.ok(validGame(restored))
})

test('the garden shelf accepts only earned items and preserves the rest of a legacy garden', () => {
  const { g, campaign, gather } = run()
  campaign()
  for (let step = 0; step < 3; step++) {
    const card = { id: 0, step }
    refused(g, { type: 'frame', card })
    assert.equal(validGame({ ...g, framed: card }), false)
    gather(neighborOrder(g, 0)!.needs)
    act(g, { type: 'post', id: 0, step }, start, 1)
    assert.ok(validGame({ ...g, framed: card }))
  }
  act(g, { type: 'display', id: 0 }, start, 1)
  act(g, { type: 'cross', cross: { id: 0, root: 0, pollen: 3, turn: 1 } }, start, 1)
  act(g, { type: 'study', cross: { id: 1, root: 1, pollen: 2, turn: 2 } }, start, 1)
  g.coins = g.gems = 0
  const legacy = JSON.parse(JSON.stringify(g))
  assert.ok(validGame(legacy))
  for (const id of [1, 0.5, -1, 6, NaN]) {
    refused(g, { type: 'pot', id })
    assert.equal(validGame({ ...g, potted: id }), false)
  }
  for (const card of [
    { id: 1, step: 0 },
    { id: 0, step: 3 },
    { id: 8, step: 0 },
    { id: 0, step: -1 },
    { id: 0, step: 0.5 },
  ]) {
    refused(g, { type: 'frame', card })
    assert.equal(validGame({ ...g, framed: card }), false)
  }
  for (const value of [null, '0', {}, []]) {
    assert.equal(validGame({ ...g, framed: value }), false)
    assert.equal(validGame({ ...g, potted: value }), false)
  }
  act(g, { type: 'pot', id: 0 }, start, 1)
  for (const step of [0, 1, 2, 2]) {
    const card = { id: 0, step }
    act(g, { type: 'frame', card }, start, 1)
    card.step = 99
    assert.deepEqual(g, { ...legacy, potted: 0, framed: { id: 0, step } })
    assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  }
  act(g, { type: 'pot', id: null }, start, 1)
  assert.deepEqual(g, { ...legacy, framed: { id: 0, step: 2 } })
  act(g, { type: 'frame', card: null }, start, 1)
  assert.deepEqual(g, legacy)
})

test('all 24 letters and eight decorations from an empty wallet with a free daisy and no deadline', (t) => {
  const { g, campaign, gather, flower, play } = run(true)
  campaign()
  const before = structuredClone(g)
  g.coins = g.gems = 0
  flower(0)
  play('sell', 0)
  const titles = new Set<string>()
  const replies = new Set<string>()
  const arrangements = new Set<string>()
  let paid = 0
  const batches = []
  for (const [id, route] of neighbors.entries()) {
    assert.equal(route.letters.length, 3)
    let previous = 0
    for (const [step, letter] of route.letters.entries()) {
      const action = { type: 'post', id, step } as const
      const order = neighborOrder(g, id)!
      titles.add(order.title)
      replies.add(letter.reply)
      arrangements.add(JSON.stringify(order.needs))
      assert.equal(new Set(order.needs.map((n) => n.id)).size, order.needs.length)
      assert.ok(order.needs.some((n) => n.id >= crops.length))
      assert.ok(order.coins > total(order.needs.map((n) => sellPrice(g, n.id) * n.count)))
      assert.equal(received(g, id), step)
      assert.ok(!ownsGift(g, id))
      refused(g, { type: 'display', id })
      const harvested = total(g.harvested)
      gather(order.needs)
      const size = total(g.harvested) - harvested
      assert.ok(size > previous && size <= 2 * g.plots.length)
      previous = size
      batches.push(Math.ceil(size / g.plots.length))
      const coins = g.coins
      act(g, action, start + titles.size * 604800000, 100 + titles.size * 7)
      paid += order.coins
      assert.equal(g.coins, coins + order.coins)
      assert.equal(received(g, id), step + 1)
      assert.ok(validGame(g))
      refused(g, action)
    }
    assert.ok(ownsGift(g, id))
    assert.equal(neighborOrder(g, id), null)
    refused(g, { type: 'post', id, step: 3 })
    const snapshot = structuredClone(g)
    act(g, { type: 'display', id }, start, 1)
    act(g, { type: 'display', id }, start, 1)
    assert.deepEqual(g, { ...snapshot, keepsake: id })
    assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  }
  assert.deepEqual([titles.size, replies.size, arrangements.size], [24, 24, 24])
  assert.deepEqual(g.letters, Array(8).fill(3))
  assert.equal(g.gems, 48)
  assert.equal(g.orders, 36)
  assert.deepEqual(g.claimed, before.claimed)
  assert.ok(g.stock.every((n) => n === 0))
  assert.equal(validGame({ ...g, keepsake: 8 }), false)
  act(g, { type: 'display', id: null }, start, 1)
  assert.equal(g.keepsake, undefined)
  assert.ok(validGame(g))
  t.diagnostic(
    JSON.stringify({
      paid,
      coins: g.coins,
      harvested: total(g.harvested) - total(before.harvested) - 1,
      crafted: total(g.crafted) - total(before.crafted),
      batches: total(batches),
    }),
  )
})

function finishBasketsWithGift() {
  const { g, campaign, gather, now, day } = run()
  campaign()
  for (let step = 0; step < 3; step++) {
    gather(neighborOrder(g, 0)!.needs)
    act(g, { type: 'post', id: 0, step }, now(), day())
  }
  act(g, { type: 'display', id: 0 }, now(), day())
  const place = { type: 'display', id: 'windmill' } as const
  const baskets = [
    [0, 0, 1, 1], [3, 3, 0, 0, 1], [5, 5, 6, 0, 0],
    [8, 8, 0, 0, 1, 2], [10, 10, 11, 0, 0, 1], [13, 13, 0, 0, 1, 2, 3],
  ]
  for (const id of [5, 1, 0, 4, 2, 3]) {
    refused(g, place)
    assert.equal(validGame({ ...g, keepsake: 'windmill' }), false)
    assert.equal(validGame({ ...g, windmillDisplayed: true }), false)
    const flowers = baskets[id]
    const quote = basketQuote(g, id, flowers)!
    gather(quote.needs)
    const coins = g.coins
    const delivery = { type: 'exchange', id, flowers } as const
    act(g, delivery, now(), day())
    assert.equal(g.coins, coins + quote.coins)
    assert.equal(g.keepsake, 0)
    refused(g, delivery)
  }
  return { g, place, now, day }
}

test('six distinct baskets unlock one shelf windmill without displacing a previous gift', () => {
  const { g, place, now, day } = finishBasketsWithGift()
  // A legacy save contains only the completed baskets. No grant flag is needed.
  const before = JSON.parse(JSON.stringify(g))
  assert.ok(validGame(before) && ownsWindmill(before))
  const duplicate = structuredClone(g)
  duplicate.exchanges![5] = duplicate.exchanges![0]
  assert.equal(ownsWindmill(duplicate), false)
  refused(duplicate, place)
  act(g, place, now(), day())
  act(g, place, now(), day())
  assert.deepEqual(g, { ...before, keepsake: 'windmill' })
  const loaded = JSON.parse(JSON.stringify(g))
  assert.ok(validGame(loaded))
  act(loaded, { type: 'display', id: null }, now(), day())
  assert.ok(ownsWindmill(loaded))
  act(loaded, place, now(), day())
  assert.deepEqual(loaded, g)
  act(loaded, { type: 'display', id: 0 }, now(), day())
  assert.deepEqual(loaded, before)
})

test('v1 windmill migration leaves the numeric gift slot readable and honors a later gift choice', () => {
  const { g, place, now, day } = finishBasketsWithGift()
  act(g, { type: 'frame', card: { id: 0, step: 2 } }, now(), day())
  act(g, { type: 'plot', id: 0 }, now(), day())
  const gift = structuredClone(g)
  assert.deepEqual(gameForSave(g), gift)
  act(g, place, now(), day())
  const original = structuredClone(g) // first windmill release stored the string directly
  assert.ok(validGame(original))
  const saved = gameForSave(gameForPlay(g))
  assert.deepEqual(g, original)
  assert.ok(!('keepsake' in saved))
  assert.equal(saved.windmillDisplayed, true)
  assert.ok(validGame(saved))
  assert.equal(validGame({ ...saved, windmillDisplayed: 'true' }), false)
  assert.equal(validGame({ ...saved, keepsake: 1 }), false)
  const loaded = gameForPlay(JSON.parse(JSON.stringify(saved)))
  assert.deepEqual(loaded, original)
  assert.deepEqual(gameForSave(loaded), saved)
  // The first windmill build can re-equip it while preserving the unknown marker.
  const reselected = { ...saved, keepsake: 'windmill' } as const
  assert.ok(validGame(reselected))
  assert.deepEqual(gameForSave(gameForPlay(reselected)), saved)
  act(loaded, { type: 'display', id: null }, now(), day())
  const { keepsake, ...empty } = gift
  assert.deepEqual(gameForSave(loaded), empty)
  assert.deepEqual(gameForPlay(JSON.parse(JSON.stringify(empty))), empty)

  const older = { ...saved, keepsake: 0 }
  assert.ok(validGame(older))
  const changed = gameForPlay(older)
  assert.deepEqual(changed, gift)
  act(changed, { type: 'display', id: null }, now(), day())
  assert.deepEqual(gameForSave(changed), empty)
})

test('only an earned arrangement unlocks its own invitation, with exact stock and unique receipts', () => {
  const { g, campaign, gather } = run()
  const action = { type: 'photo', id: 0 } as const
  refused(g, action)
  assert.equal(validGame({ ...g, photos: [] }), false)
  campaign()
  assert.equal(g.photos, undefined)
  refused(g, action)
  for (const id of [-1, NaN, 0.5, photos.length, 8, 9, 10]) {
    assert.equal(commission(g, id), null)
    refused(g, { ...action, id })
  }
  gather(commission(g, 0)!.needs)
  const stock = g.stock.slice()
  act(g, action, start, 1)
  assert.ok(commission(g, 1))
  assert.ok(commission(g, 8))
  assert.ok(commission(g, 9))
  assert.equal(commission(g, 10), null)
  for (const n of photos[0].needs) {
    const restored = g.stock.slice()
    restored[n.id] = stock[n.id]
    assert.equal(validGame({ ...g, stock: restored }), false)
  }
  gather(commission(g, 8)!.needs)
  act(g, { ...action, id: 8 }, start, 2)
  gather(photos[0].needs)
  refused(JSON.parse(JSON.stringify(g)), action)
  assert.ok(validGame(g))
  for (const photos of [null, {}, ['0'], [24], [0.5], [-1], [8], [8, 0], [0, 0], [0, 8, 0]])
    assert.equal(validGame({ ...g, photos }), false)
})

test('12 pairs and both choices remain free and untimed in either branch order', (t) => {
  const { g, campaign, gather, flower, play } = run(true)
  campaign()
  assert.equal(new Set(pairs.map((p) => [p.left, p.right].sort().join())).size, 12)
  assert.equal(new Set(photos.map((p) => p.caption)).size, 24)
  assert.equal(
    new Set(photos.map((p) => JSON.stringify([...p.needs].sort((a, b) => a.id - b.id)))).size,
    24,
  )
  const before = structuredClone(g)
  g.coins = g.gems = 0
  flower(0)
  play('sell', 0)
  flower(0)
  play('sell', 0)
  let paid = 0
  const route = [0, 9, 8, 5, 3, 6, 7, 4, 2, 1, ...Array.from({ length: 14 }, (_, i) => 23 - i)]
  for (const id of route) {
    const order = commission(g, id)!
    assert.equal(new Set(order.needs.map((n) => n.id)).size, order.needs.length)
    assert.ok(order.needs.some((n) => n.id >= crops.length))
    assert.ok(order.coins > total(order.needs.map((n) => sellPrice(g, n.id) * n.count)))
    gather(order.needs)
    const action = { type: 'photo', id } as const
    act(g, action, start + id * 86400000, 150 + id)
    paid += order.coins
    assert.equal(commission(g, id), null)
    refused(g, action)
    assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  }
  assert.deepEqual(g.photos, route)
  assert.equal(g.gems, 40)
  assert.equal(g.orders, 36)
  assert.equal(g.letters, undefined)
  assert.deepEqual(g.claimed, before.claimed)
  assert.ok(g.stock.every((n) => !n))
  t.diagnostic(
    JSON.stringify({
      paid,
      coins: g.coins,
      harvested: total(g.harvested) - total(before.harvested) - 2,
      crafted: total(g.crafted) - total(before.crafted),
    }),
  )
})

test('exhibit action scores the saved draft only and never spends or pays out', () => {
  const { g, campaign } = run()
  campaign()
  g.coins = g.gems = 0
  assert.ok(validGame(g))
  const before = structuredClone(g)
  for (const id of [-1, 0.5, 8, NaN]) {
    assert.throws(() => act(g, { type: 'arrange', id, draft: emptyDraft() }, 1, 1))
  }
  const place = (draft: Draft, id = 0) => act(g, { type: 'arrange', id, draft }, 1, 1)
  const exhibit = (id = 0) => act(g, { type: 'exhibit', id }, 1, 1)
  assert.throws(() => exhibit())
  assert.throws(() => place([0, 6, 0, 1, 13]))
  assert.deepEqual(g, before)
  const original = [0, 0, 6, 6, 2]
  const perfect = [0, 6, 0, 1, 2]
  const tied = [0, 1, 7, 1, 2]
  place(original)
  exhibit()
  assert.equal(record(g.exhibits?.[0]), 1)
  place(perfect)
  exhibit()
  const once = structuredClone(g)
  exhibit()
  assert.deepEqual(g, once)
  for (const draft of [tied, original]) {
    place(draft)
    exhibit()
    assert.equal(record(g.exhibits?.[0]), 3)
    assert.deepEqual(g.exhibits?.[0].best, perfect)
    assert.deepEqual(g.exhibits?.[0].shown, draft)
  }
  const incomplete = emptyDraft()
  place(incomplete)
  incomplete[0] = 1
  place([4, 0, 7, 7, 10], 1)
  exhibit(1)
  const partial = structuredClone(g)
  assert.throws(() => exhibit())
  assert.deepEqual(g, partial)
  const { exhibits, ...garden } = g
  assert.equal(exhibits?.length, 2)
  assert.deepEqual(exhibits?.[0], { id: 0, draft: emptyDraft(), best: perfect, shown: original })
  assert.ok(validGame(g))
  assert.ok(!validGame({ ...g, exhibits: [exhibits![0], exhibits![0]] }))
  assert.deepEqual(garden, before)
})

test('first all-variety market photo needs eight stalls and stays fixed after edits and reloads', () => {
  const { g, campaign } = run()
  campaign()
  const original = structuredClone(g)
  const all = [
    [0, 6, 0, 1, 2],
    [4, 0, 7, 7, 10],
    [5, 9, 13, 8, 3],
    [0, 0, 2, 9, 3],
    [4, 2, 11, 4, 2],
    [0, 13, 3, 5, 12],
    [1, 4, 1, 12, 1],
    [5, 7, 14, 7, 5],
  ]
  function present(id: number, draft = all[id]) {
    act(g, { type: 'arrange', id, draft }, 1, 1)
    act(g, { type: 'exhibit', id }, 1, 1)
    assert.ok(validGame(g))
  }
  for (const id of [7, 3, 6, 1, 5, 0, 2]) present(id)
  assert.equal(g.fairPhoto, undefined)
  assert.ok(!validGame({ ...g, fairPhoto: all }))
  present(4, [4, 2, 7, 10, 2])
  assert.equal(g.fairPhoto, undefined)
  assert.ok(!validGame({ ...g, fairPhoto: all.map((d, i) => (i === 4 ? [4, 2, 7, 10, 2] : d)) }))
  present(4)
  assert.deepEqual(g.fairPhoto, all)
  present(0, [0, 0, 6, 1, 2])
  present(4, [4, 2, 7, 10, 2])
  assert.deepEqual(g.fairPhoto, all)
  assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  const { exhibits, fairPhoto, ...garden } = g
  assert.deepEqual(garden, original)
  for (const invalid of [
    null,
    [],
    {},
    all.slice(0, 7),
    [...all, all[0]],
    [null, ...all.slice(1)],
    [emptyDraft(), ...all.slice(1)],
    [all[1], ...all.slice(1)],
  ]) {
    assert.ok(!validGame({ ...g, fairPhoto: invalid }))
  }
  assert.ok(!validGame({ ...original, fairPhoto }))
  const lower = exhibits!.map((e) => (e.id === 0 ? { ...e, best: e.shown } : e))
  assert.ok(!validGame({ ...g, exhibits: lower }))
})

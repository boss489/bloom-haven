import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atRisk, batchQuote, plan, plantOrder, requirements, seedBudget, shortages } from '../src/planting.ts'
import { act, crops, newGame, validGame } from '../src/engine.ts'

test('overlapping recipes share stems, including flowers still growing and finished bouquets', () => {
  const g = newGame()
  // Two spring bouquets, one sunshine bouquet, three loose daisies; one bouquet already in stock.
  const needs = [
    { id: 15, count: 2 },
    { id: 16, count: 1 },
    { id: 0, count: 3 },
  ]
  g.stock[15] = 1
  g.crafted[0] = 1
  g.harvested[0] = 3
  g.harvested[1] = 1
  g.stock[0] = 1
  assert.ok(validGame(g))
  assert.deepEqual(plan(g, needs), { free: [3, 5], seeds: [0, 0], cost: 0, remaining: 2 })
  assert.throws(() => plantOrder(g, needs, 10, 1))
  g.shop = 1
  g.selected = 2
  plantOrder(g, needs, 10, 1)
  assert.equal(g.selected, 2)
  assert.equal(plan(g, needs).seeds.length, 0)
  assert.equal(plan(g, needs).remaining, 2)
  assert.ok(validGame(g))
})
test('assistant never overspends or duplicates seeds and keeps planting atomic on failure', () => {
  const g = newGame()
  g.shop = 1
  g.coins = 4
  const needs = [
    { id: 1, count: 2 },
    { id: 2, count: 2 },
  ]
  const before = structuredClone(g)
  assert.equal(plan(g, needs).cost, 5)
  assert.throws(() => plantOrder(g, needs, 1, 1))
  assert.deepEqual(g, before)
  g.coins = 9
  assert.throws(() =>
    plantOrder(
      g,
      [
        { id: 1, count: 2 },
        { id: 3, count: 1 },
      ],
      1,
      1,
    ),
  )
  assert.deepEqual(g.plots, before.plots)
  plantOrder(g, needs, 1, 1)
  assert.equal(g.coins, 4)
  assert.throws(() => plantOrder(g, needs, 1, 1))
  assert.equal(g.coins, 4)
  assert.ok(validGame(g))
})

test('reserve only consumed stock for loose flowers, shared stems and missing bouquets', () => {
  const g = newGame()
  const needs = [
    { id: 15, count: 1 },
    { id: 16, count: 1 },
    { id: 0, count: 2 },
  ]
  g.stock[0] = 5
  g.stock[1] = 2
  g.stock[2] = 2
  assert.equal(requirements(g, needs)[0], 5)
  assert.deepEqual(atRisk(g, needs, 'sell', 0), [{ id: 0, count: 1 }])
  assert.deepEqual(atRisk(g, needs, 'sell', 1), [])
  assert.deepEqual(atRisk(g, needs, 'craft', 15), [])
  g.stock[15] = 1
  g.stock[0] -= 2
  g.stock[1]--
  assert.deepEqual(atRisk(g, needs, 'sell', 15), [{ id: 15, count: 1 }])
  assert.deepEqual(atRisk(g, needs, 'sell', 1), [])
  assert.deepEqual(atRisk(g, needs, 'craft', 15), [{ id: 0, count: 2 }])
  assert.deepEqual(atRisk(g, needs, 'craft', 16), [])
  assert.deepEqual(atRisk(g, [], 'craft', 15), [])
  g.stock[0]++
  assert.deepEqual(atRisk(g, needs, 'craft', 15), [{ id: 0, count: 1 }])
  g.stock[0]++
  assert.deepEqual(atRisk(g, needs, 'craft', 15), [])
  g.stock[15]++
  assert.deepEqual(atRisk(g, needs, 'sell', 15), [])
  g.stock[0] = 0
  assert.equal(shortages(g, needs)[0], 1) // two daisies on the starting plots
  assert.deepEqual(plan(g, needs).seeds, [0])
})


test('seed budget quotes affordable empty plots across all species and balances without changing state', () => {
  for (const [id, crop] of crops.entries()) {
    for (const count of [0, 1, 6, 12]) {
      for (const coins of [0, 1, crop.cost * 2, crop.cost * 12 + 1]) {
        const g = newGame()
        g.stage = crop.stage
        g.selected = id
        g.coins = coins
        g.plots = Array.from({ length: 12 }, (_, i) => i < count ? null : { crop: 0, ready: 1 })
        const expected = crop.cost ? Math.min(count, Math.floor(coins / crop.cost)) : count
        const before = structuredClone(g)
        const budget = seedBudget(g)
        assert.equal(budget.empty, count)
        assert.equal(budget.cost, expected * crop.cost)
        assert.deepEqual(budget.ids, Array.from({ length: expected }, (_, i) => i))
        assert.deepEqual(g, before)
        for (const bed of budget.ids) act(g, { type: 'plot', id: bed }, 100, 1)
        assert.equal(g.coins, coins - budget.cost)
        assert.equal(g.plots.filter(p => p === null).length, count - expected)
        assert.equal(g.selected, id)
      }
    }
  }
})
test('partial budget skips existing plants and recalculates after a spend', () => {
  const g = newGame()
  g.coins = 3
  g.selected = 1
  assert.deepEqual(seedBudget(g), { ids: [3], empty: 2, cost: 2 })
  act(g, { type: 'plot', id: 3 }, 100, 1)
  assert.deepEqual(seedBudget(g), { ids: [], empty: 1, cost: 0 })
  assert.deepEqual(seedBudget(g, 0), { ids: [5], empty: 1, cost: 0 })
  assert.equal(g.selected, 1)
  assert.ok(validGame(g))
})


test('batch quantity can reserve empty beds for a second crop and clamps to live funds', () => {
  const g = newGame()
  g.plots.fill(null)
  g.selected = 2
  g.coins = 9
  assert.deepEqual(batchQuote(g), { ids: [0, 1, 2], max: 3, empty: 6, cost: 9 })
  assert.deepEqual(batchQuote(g, 1), { ids: [0], max: 3, empty: 6, cost: 3 })
  assert.deepEqual(batchQuote(g, 8), batchQuote(g))
  assert.deepEqual(batchQuote(g, Number.NaN), batchQuote(g))
  const quote = batchQuote(g, 1)
  for (const id of quote.ids) act(g, { type: 'plot', id }, 100, 1)
  act(g, { type: 'select', id: 1 }, 100, 1)
  assert.deepEqual(batchQuote(g, 2), { ids: [1, 2], max: 3, empty: 5, cost: 4 })
  for (const id of batchQuote(g, 2).ids) act(g, { type: 'plot', id }, 100, 1)
  assert.deepEqual(g.plots.map(p => p?.crop ?? null), [2, 1, 1, null, null, null])
  assert.equal(g.coins, 2)
  g.selected = 2
  assert.deepEqual(batchQuote(g, 20), { ids: [], max: 0, empty: 3, cost: 0 })
  g.selected = 0
  g.coins = 0
  assert.deepEqual(batchQuote(g, 0), { ids: [3], max: 3, empty: 3, cost: 0 })
  assert.deepEqual(batchQuote(g), { ids: [3, 4, 5], max: 3, empty: 3, cost: 0 })
})

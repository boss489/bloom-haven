import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atRisk, plan, plantOrder, requirements, shortages } from '../src/planting.ts'
import { newGame, validGame } from '../src/engine.ts'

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

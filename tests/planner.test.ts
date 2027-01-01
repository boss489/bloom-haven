import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  act,
  commission,
  daily,
  extra,
  neighborOrder,
  newGame,
  story,
  type Game,
  type Need,
} from '../src/engine.ts'
import { photos } from '../src/commissions.ts'
import { neighbors } from '../src/letters.ts'
import { beds, harvestSchedule, ingredients, nextStep } from '../src/planner.ts'
import { atRisk, plantOrder } from '../src/planting.ts'

test('the garden counts all beds but the first shortcut takes only the requested daisy', () => {
  const g = newGame()
  const before = structuredClone(g)
  assert.deepEqual(beds(g, 100), { dry: [4], growing: [], ripe: [0, 1, 2], empty: [3, 5] })
  assert.deepEqual(nextStep(g, 100, story(g)!.needs), { kind: 'harvest', ids: [0] })
  assert.deepEqual(g, before)
  act(g, { type: 'plot', id: 0 }, 100, 1)
  assert.equal(nextStep(g, 100, story(g)!.needs).kind, 'deliver')
  act(g, { type: 'deliver' }, 100, 1)
  assert.deepEqual(nextStep(g, 100, story(g)!.needs), { kind: 'harvest', ids: [1, 2] })
})

test('stems held loose and in two recipes count once, including stock and all planted stages', () => {
  const g = newGame()
  const needs = [
    { id: 15, count: 2 },
    { id: 16, count: 1 },
    { id: 0, count: 3 },
  ]
  g.stock[15] = 1
  g.stock[0] = 1
  g.plots[3] = { crop: 0, ready: 110 }
  assert.deepEqual(ingredients(g, needs), [
    { id: 0, need: 6, stock: 1, planted: 3, missing: 2 },
    { id: 1, need: 1, stock: 0, planted: 1, missing: 0 },
    { id: 2, need: 2, stock: 0, planted: 1, missing: 1 },
  ])
  assert.deepEqual(beds(g, 109).growing, [3])
  assert.deepEqual(beds(g, 110).ripe, [0, 1, 2, 3])
})

test('an earlier bloom wins over a redundant seed and care never targets an unrelated crop', () => {
  const g = newGame()
  const needs = [{ id: 0, count: 1 }]
  g.plots[0] = { crop: 0, ready: 140 }
  g.plots[3] = { crop: 0, ready: 130 }
  assert.deepEqual(nextStep(g, 120, needs), { kind: 'care', ids: [3] })
  assert.deepEqual(nextStep(g, 131, needs), { kind: 'harvest', ids: [3] })
  assert.deepEqual(nextStep(g, 141, needs), { kind: 'harvest', ids: [0] })
  g.plots[3] = g.plots[0] = null
  assert.deepEqual(nextStep(g, 141, needs), { kind: 'water', ids: [4] })
})

test('manual planting remains one bed, shop planting quotes the current batch, low funds never overspend', () => {
  const g = newGame()
  g.plots.fill(null)
  const needs = [{ id: 1, count: 8 }]
  assert.deepEqual(nextStep(g, 100, needs), { kind: 'select', crop: 1 })
  g.selected = 1
  assert.deepEqual(nextStep(g, 100, needs), { kind: 'plant', ids: [0], crop: 1 })
  g.shop = 1
  const step = nextStep(g, 100, needs)
  assert.equal(step.kind, 'plan')
  assert.equal(step.batch.cost, 12)
  assert.equal(step.batch.remaining, 2)
  g.coins = 2
  assert.equal(nextStep(g, 100, needs).kind, 'plant')
  act(g, { type: 'plot', id: 0 }, 100, 1)
  assert.equal(g.coins, 0)
  assert.equal(nextStep(g, 100, needs).kind, 'water')
  act(g, { type: 'plot', id: 0 }, 100, 1)
  assert.equal(nextStep(g, 100, needs).kind, 'care')
  act(g, { type: 'plot', id: 0 }, 6000, 1)
  assert.equal(nextStep(g, 6000, needs).kind, 'funds')
  g.plots.fill({ crop: 0, ready: 1 })
  assert.equal(nextStep(g, 6000, needs).kind, 'full')
  assert.equal(g.coins, 0)
})

// Each order starts with empty beds. Follow only the recommended actions and
// let flowers mature naturally. No surplus or unintended stock should remain.
function prepare(g: Game, needs: Need[]) {
  let now = 100
  for (let n = 0; n < 100; n++) {
    const step = nextStep(g, now, needs)
    switch (step.kind) {
      case 'plan': {
        const coins = g.coins
        plantOrder(g, needs, now, 1)
        assert.equal(g.coins, coins - step.batch.cost)
        break
      }
      case 'water':
      case 'harvest':
        for (const id of step.ids) act(g, { type: 'plot', id }, now, 1)
        break
      case 'care':
        now = g.plots[step.ids[0]]!.ready
        break
      case 'tie':
        assert.deepEqual(atRisk(g, needs, 'craft', step.id), [])
        act(g, { type: 'craft', id: step.id }, now, 1)
        break
      case 'deliver':
        assert.ok(g.plots.every((p) => !p))
        assert.deepEqual(
          g.stock,
          g.stock.map((_, i) => needs.find((n) => n.id === i)?.count ?? 0),
        )
        return
      default:
        assert.fail('Unexpected step ' + step.kind)
    }
  }
  assert.fail('Order did not converge')
}

test('all story orders, postcards, commissions and daily and repeat orders reach delivery', () => {
  function garden(orders: number) {
    const g = newGame()
    g.coins = 10000
    g.stage = 5
    g.shop = 3
    g.orders = orders
    g.plots = Array(12).fill(null)
    return g
  }
  for (let i = 0; i < 36; i++) {
    const g = garden(i)
    prepare(g, story(g)!.needs)
  }
  for (const [id, neighbor] of neighbors.entries()) {
    for (const step of neighbor.letters.keys()) {
      const g = garden(36)
      g.letters = neighbors.map((_, i) => (i === id ? step : 0))
      prepare(g, neighborOrder(g, id)!.needs)
    }
  }
  for (const [id, photo] of photos.entries()) {
    const g = garden(36)
    if (photo.after !== undefined) g.photos = [photo.after]
    prepare(g, commission(g, id)!.needs)
  }
  for (let i = 0; i < 3; i++) {
    const g = garden(36)
    g.dailyDay = 1
    g.dailyCount = i
    prepare(g, daily(g, 1)!.needs)
    const repeat = garden(36)
    repeat.extras = i
    prepare(repeat, extra(repeat).needs)
  }
})


test('harvest schedule uses actual deadlines, groups mixed crops and separates unwatered stock', () => {
  const g = newGame()
  g.plots = [
    { crop: 2, ready: 7000 }, { crop: 0, ready: 1 },
    { crop: 2, ready: 5001 }, { crop: 1, ready: 0 },
    { crop: 2, ready: 0 }, { crop: 0, ready: 2500 },
  ]
  const before = structuredClone(g)
  assert.deepEqual(harvestSchedule(g, 2000), [
    { crop: 0, dry: 0, ripe: 1, growing: 1, next: 1, last: 1 },
    { crop: 2, dry: 1, ripe: 0, growing: 2, next: 4, last: 5 },
    { crop: 1, dry: 1, ripe: 0, growing: 0, next: null, last: null },
  ])
  assert.deepEqual(g, before)
  assert.deepEqual(harvestSchedule(g, 7000).map(n => [n.crop, n.ripe, n.dry, n.next]), [
    [0, 2, 0, null], [2, 2, 1, null], [1, 0, 1, null],
  ])
  g.plots.fill(null)
  assert.deepEqual(harvestSchedule(g, 7000), [])
})

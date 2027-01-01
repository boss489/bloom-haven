import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, crops, newGame, validGame, type Game } from '../src/engine.ts'
import { basketQuote, basketShape, exchangeSpent, exchanges } from '../src/exchange.ts'
import { requirements } from '../src/planting.ts'
const combos = [
  [0, 0, 1, 1], [3, 3, 0, 0, 1], [5, 5, 6, 0, 0],
  [8, 8, 0, 0, 1, 2], [10, 10, 11, 0, 0, 1], [13, 13, 0, 0, 1, 2, 3],
]
test('all six regional baskets have attainable combinations, plus alternate compositions', () => {
  for (const [id, target] of exchanges.entries()) {
    const pool = crops.flatMap((c, i) => c.stage <= id ? [i] : [])
    const found: number[][] = []
    function search(soFar: number[], start: number) {
      if (found.length >= 3) return
      if (soFar.length === target.total) {
        if (basketShape(id, soFar)?.full) found.push(soFar)
        return
      }
      for (let i = start; i < pool.length; i++) {
        if (soFar.filter(c => c === pool[i]).length >= target.max) continue
        search([...soFar, pool[i]], i)
      }
    }
    search([], 0)
    assert.ok(found.length >= 3, target.name)
    assert.ok(basketShape(id, combos[id])?.full, target.name)
  }
})
test('basket rejects wrong composition, unavailable and reserved inventory; legal delivery is atomic, once-only and survives reload', () => {
  const g = newGame()
  assert.ok(validGame(g))
  const before = structuredClone(g)
  assert.throws(() => act(g, { type: 'exchange', id: 0, flowers: combos[0] }, 1000, 1))
  assert.throws(() => act(g, { type: 'exchange', id: 1, flowers: combos[1] }, 1000, 1))
  assert.deepEqual(g, before)
  for (const id of [0, 1]) { g.stock[id] = 2; g.harvested[id] = 2 }
  assert.ok(validGame(g))
  assert.equal(basketQuote(g, 0, [0, 0, 0, 1])?.ready, false)
  assert.equal(basketQuote(g, 0, [0, 0, 1, 2])?.ready, false)
  assert.equal(basketQuote(g, 0, [0, 0, 1, 3]), null)
  const reserved = requirements(g, [{ id: 0, count: 1 }])
  assert.deepEqual(basketQuote(g, 0, combos[0], reserved)?.shortage, [{ id: 0, count: 1 }])
  assert.equal(basketQuote(g, 0, combos[0], reserved)?.ready, false)
  const quote = basketQuote(g, 0, combos[0])!
  assert.ok(quote.ready)
  const coins = g.coins
  act(g, { type: 'exchange', id: 0, flowers: combos[0] }, 1000, 1)
  assert.equal(g.coins, coins + quote.coins)
  assert.deepEqual(g.stock.slice(0, 2), [0, 0])
  assert.deepEqual(g.exchanges, [{ id: 0, flowers: combos[0] }])
  assert.ok(validGame(JSON.parse(JSON.stringify(g))))
  const done = structuredClone(g)
  assert.throws(() => act(g, { type: 'exchange', id: 0, flowers: combos[0] }, 1000, 1))
  assert.deepEqual(g, done)
})
test('invalid exchange save records cannot consume nonexistent inventory or duplicate badges', () => {
  const g = newGame()
  const record = { id: 0, flowers: combos[0] }
  g.exchanges = [record]
  assert.equal(validGame(g), false)
  for (const id of [0, 1]) g.harvested[id] = 4
  assert.ok(validGame(g))
  g.exchanges = [record, record]
  assert.equal(exchangeSpent(g), null)
  assert.equal(validGame(g), false)
  g.exchanges = [{ id: 0, flowers: [0, 0, 1] }]
  assert.equal(validGame(g), false)
  g.exchanges = [{ id: 1, flowers: combos[1] }]
  assert.equal(validGame(g), false)
  g.exchanges = [{ id: 0, flowers: new Array(4) }]
  assert.equal(validGame(g), false)
  delete g.exchanges
  assert.ok(validGame(g))
})

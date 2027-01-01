import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, bouquets, crops, newGame, validGame, type Game } from '../src/engine.ts'
import { journals, journalProgress, journalRegion, journalReward, validJournal } from '../src/journal.ts'

let time = 1000
function harvest(g: Game, id: number) {
  const bed = g.plots.findIndex(p => !p)
  assert.ok(bed >= 0)
  act(g, { type: 'select', id }, time, 1)
  act(g, { type: 'plot', id: bed }, time, 1)
  act(g, { type: 'plot', id: bed }, time, 1)
  time += 100000
  act(g, { type: 'plot', id: bed }, time, 1)
}

test('old v1 save, fresh goals, cancellation, restart and once-only reward use actual counters', () => {
  const g = newGame()
  assert.ok(validGame(g))
  act(g, { type: 'plot', id: 0 }, time, 1)
  act(g, { type: 'plot', id: 1 }, time, 1)
  const before = structuredClone(g)
  assert.throws(() => act(g, { type: 'journalStart', id: 2 }, time, 1))
  assert.deepEqual(g, before)
  act(g, { type: 'journalStart', id: 0 }, time, 1)
  assert.deepEqual(journalProgress(g)?.goals.map(n => n.done), [0, 0])
  const started = structuredClone(g)
  assert.throws(() => act(g, { type: 'journalClaim', id: 0 }, time, 1))
  assert.throws(() => act(g, { type: 'journalStart', id: 1 }, time, 1))
  assert.throws(() => act(g, { type: 'journalCancel', id: 1 }, time, 1))
  assert.deepEqual(g, started)
  harvest(g, 0)
  assert.equal(journalProgress(g)?.goals[0].done, 1)
  const stock = [...g.stock]
  act(g, { type: 'journalCancel', id: 0 }, time, 1)
  assert.deepEqual(g.stock, stock)
  act(g, { type: 'journalStart', id: 0 }, time, 1)
  assert.equal(journalProgress(g)?.goals[0].done, 0)
  for (let i = 0; i < 3; i++) harvest(g, 0)
  for (let i = 0; i < 2; i++) harvest(g, 1)
  assert.ok(journalProgress(g)?.ready)
  const reloaded = JSON.parse(JSON.stringify(g))
  assert.deepEqual(journalProgress(reloaded), journalProgress(g))
  const coins = g.coins, gathered = [...g.stock]
  act(g, { type: 'journalClaim', id: 0 }, time, 1)
  assert.deepEqual(g.journal, { earned: [0] })
  assert.equal(g.coins, coins + journalReward(0))
  assert.deepEqual(g.stock, gathered)
  const completed = structuredClone(g)
  assert.throws(() => act(g, { type: 'journalClaim', id: 0 }, time, 1))
  assert.throws(() => act(g, { type: 'journalStart', id: 0 }, time, 1))
  assert.deepEqual(g, completed)
  assert.ok(validGame(g))
})

test('all twelve regional stamps have local-stage goals and can be completed without purchase', () => {
  const g = newGame()
  g.stage = 5
  g.coins = 10000
  g.plots = Array(12).fill(null)
  for (const [id, entry] of journals.entries()) {
    for (const n of entry.goals) {
      const item = [...crops, ...bouquets][n.id]
      assert.ok(item.stage <= journalRegion(id), entry.name)
    }
    act(g, { type: 'journalStart', id }, time, 1)
    for (const n of entry.goals) {
      for (let i = 0; i < n.count; i++) {
        if (n.id < crops.length) harvest(g, n.id)
        else {
          for (const stem of bouquets[n.id - crops.length].needs)
            for (let j = 0; j < stem.count; j++) harvest(g, stem.id)
          act(g, { type: 'craft', id: n.id }, time, 1)
        }
      }
    }
    assert.ok(journalProgress(g)?.ready, entry.name)
    const coins = g.coins, stock = [...g.stock]
    act(g, { type: 'journalClaim', id }, time, 1)
    assert.equal(g.coins, coins + journalReward(id))
    assert.deepEqual(g.stock, stock)
    assert.ok(validJournal(g))
  }
  assert.equal(g.journal?.earned.length, 12)
  assert.equal(journals.reduce((sum, _, id) => sum + journalReward(id), 0), 720)
})

test('invalid optional journal data cannot pass save validation', () => {
  const g = newGame()
  g.journal = { earned: [0, 0] }
  assert.equal(validGame(g), false)
  g.journal = { earned: [0] }
  assert.equal(validGame(g), false) // no flower counters
  g.journal = { earned: [], active: { id: 0, baseline: [1, 0] } }
  assert.equal(validGame(g), false)
  g.journal = { earned: [], active: { id: 4, baseline: [0, 0, 0] } }
  assert.equal(validGame(g), false)
  delete g.journal
  assert.ok(validGame(g))
})

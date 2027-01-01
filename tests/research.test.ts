import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, crops, newGame, validGame, type Game } from '../src/engine.ts'
import {
  canStudy,
  currentCross,
  pattern,
  variants,
  type Cross,
} from '../src/research.ts'
import { plate } from '../src/specimens.ts'

const solutions = [
  { id: 0, root: 0, pollen: 3, turn: 1 },
  { id: 1, root: 1, pollen: 2, turn: 2 },
  { id: 2, root: 4, pollen: 0, turn: 3 },
  { id: 3, root: 5, pollen: 6, turn: 3 },
  { id: 4, root: 6, pollen: 7, turn: 4 },
  { id: 5, root: 8, pollen: 9, turn: 3 },
]
function hill() {
  const g = newGame()
  Object.assign(g, { stage: 1, shop: 1, orders: 6, coins: 0 })
  g.harvested.splice(0, 3, 7, 5, 5)
  g.crafted.splice(0, 2, 1, 1)
  assert.ok(validGame(g))
  return g
}
const submit = (g: Game, cross: Cross) => act(g, { type: 'cross', cross }, 100, 7)
const draft = (g: Game, cross: Cross) => act(g, { type: 'study', cross }, 100, 7)

test('all 216 crosses have deterministic mark positions and each card has one solution', () => {
  assert.equal(variants.length, 6)
  assert.equal(crops.length, 15)
  assert.equal(new Set(variants.map((_, id) => plate(id, true))).size, 6)
  const g = hill()
  for (const [id, v] of variants.entries()) {
    const winners = []
    let attempts = 0
    for (const root of v.roots) {
      for (const pollen of v.pollen) {
        const original = pattern({ id, root, pollen, turn: 0 }).right
        for (let turn = 0; turn < 6; turn++) {
          const cross = { id, root, pollen, turn }
          const { left, right, result, match } = pattern(cross)
          attempts++
          for (let i = 0; i < 6; i++) {
            const bit = 2 ** i
            assert.equal(!!(right & bit), !!(original & 2 ** ((i + 6 - turn) % 6)))
            assert.equal(!!(result & bit), !!(left & bit) !== !!(right & bit))
          }
          if (match) winners.push(cross)
          else {
            const before = structuredClone(g)
            assert.throws(() => submit(g, cross), /무늬/)
            assert.deepEqual(g, before)
          }
        }
      }
    }
    assert.equal(attempts, 36)
    assert.deepEqual(winners, [solutions[id]])
    submit(g, winners[0])
    assert.ok(validGame(g))
  }
})

test('discoveries unlock both branches, are free and do not replace a previous result on replay', () => {
  const g = hill()
  act(g, { type: 'start' }, 100, 7)
  const before = structuredClone(g)
  const available = (id: number) => canStudy(g.research?.album ?? [], id)
  const order = [2, 1, 4, 0, 3, 5]
  for (const id of order) {
    if (id === 4) assert.equal(available(3), false)
    if (id !== 5) assert.equal(available(5), false)
    assert.ok(available(id))
    const cross = { ...solutions[id] }
    assert.match(submit(g, cross), /발견/)
    cross.turn = 0
    const saved = JSON.stringify(g)
    assert.match(submit(g, solutions[id]), /이미/)
    assert.equal(JSON.stringify(g), saved)
    assert.ok(validGame(g))
  }
  const { research, ...rest } = g
  assert.deepEqual(research?.album, order.map((id) => solutions[id]))
  assert.deepEqual(rest, before)
})

test('trial choices survive a JSON round trip, other discoveries and duplicate submissions', () => {
  const g = hill()
  const partial = { ...solutions[2], turn: 5 }
  draft(g, partial)
  draft(g, solutions[1])
  draft(g, solutions[0])
  const restored = JSON.parse(JSON.stringify(g))
  assert.ok(validGame(restored))
  submit(restored, currentCross(restored.research, 1))
  draft(restored, solutions[1])
  submit(restored, solutions[1])
  assert.deepEqual(restored.research?.drafts, [partial, solutions[0]])
  assert.deepEqual(currentCross(restored.research, 2), partial)
  assert.ok(validGame(restored))
})

test('reject early, malformed or impossible trials and forged album entries without mutation', () => {
  const fresh = newGame()
  const first = solutions[0]
  assert.throws(() => submit(fresh, first))
  assert.throws(() => draft(fresh, first))
  assert.deepEqual(fresh, newGame())
  assert.ok(!validGame({ ...fresh, research: { album: [first], drafts: [] } }))
  const g = hill()
  for (const cross of [
    solutions[3], solutions[4], solutions[5],
    ...['id', 'root', 'pollen', 'turn'].flatMap((key) =>
      [-1, 0.5, '0', null, NaN, 11, 6].map((value) => ({ ...first, [key]: value })),
    ),
    { ...first, root: 3 }, { ...first, pollen: 0 },
  ]) {
    assert.throws(() => draft(g, cross))
    assert.throws(() => submit(g, cross))
    assert.ok(!validGame({ ...g, research: { album: [], drafts: [cross] } }))
    assert.ok(!validGame({ ...g, research: { album: [cross], drafts: [] } }))
  }
  for (const research of [
    null, {}, { album: [], drafts: null }, { album: null, drafts: [] },
    { album: [null], drafts: [] }, { album: [first, first], drafts: [] },
    { album: [{ ...first, turn: 2 }], drafts: [] },
    { album: [], drafts: [first, first] }, { album: [], drafts: [null] },
    { album: [...solutions].reverse(), drafts: [] },
  ]) assert.equal(validGame({ ...g, research }), false)
  assert.deepEqual(g, hill())
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, crops, newGame, validGame } from '../src/engine.ts'
import { briefs, emptyDraft, judge, stems, validExhibits, type Draft } from '../src/exhibition.ts'

test('each stall accepts several bouquets, including different perfect sets of flowers', (t) => {
  assert.equal(stems.length, crops.length)
  assert.equal(briefs.length, 8)
  assert.equal(new Set(briefs.flatMap((b) => b.tray)).size, crops.length)
  for (const brief of briefs) {
    assert.equal(new Set(brief.tray).size, 6)
    const scores = [0, 0, 0, 0]
    const perfect = new Set<string>()
    function inspect(draft: number[]) {
      if (draft.length < 5) {
        for (const crop of brief.tray) inspect([...draft, crop])
        return
      }
      const { ribbons } = judge(brief, draft)
      scores[ribbons]++
      if (ribbons === 3) perfect.add([...draft].sort((a, b) => a - b).join(','))
    }
    inspect([])
    assert.ok(scores.every((n) => n > 0))
    assert.ok(perfect.size >= 2)
    t.diagnostic(
      brief.title + ' 0/1/2/3 ribbons ' + scores.join('/') + ', distinct perfect sets ' + perfect.size,
    )
  }
})

test('stem count, exact accent and number of colors, and maximum cost are mandatory', () => {
  const grade = (draft: Draft) => judge(briefs[0], draft)
  assert.equal(grade([0, 6, 0, 1, null]).ribbons, 0)
  assert.equal(grade([0, 6, 0, 0, 2]).ribbons, 0)
  assert.equal(grade([0, 6, 0, 1, 6]).ribbons, 0)
  assert.equal(grade([0, 6, 0, 11, 2]).ribbons, 0)
  assert.equal(grade([7, 6, 7, 1, 2]).ribbons, 0)
  assert.equal(grade([0, 0, 6, 6, 2]).ribbons, 1)
  assert.equal(grade([0, 0, 6, 1, 2]).ribbons, 2)
  assert.equal(grade([0, 6, 0, 1, 2]).ribbons, 3)
  assert.equal(grade([0, 6, 7, 1, 11]).ribbons, 0)
  const atLimit = grade([0, 1, 7, 1, 2])
  assert.equal(atLimit.cost, 10)
  assert.equal(atLimit.ribbons, 3)
})

test('position and variety bonuses are independent even with equal budgets', () => {
  const hill = [5, 9, 13, 8, 3]
  const flat = [5, 13, 3, 9, 8]
  assert.deepEqual(
    judge(briefs[2], hill).bonuses.map((x) => x.met),
    [true, true],
  )
  assert.deepEqual(
    judge(briefs[2], flat).bonuses.map((x) => x.met),
    [false, true],
  )
  assert.deepEqual(judge(briefs[2], hill).cost, judge(briefs[2], flat).cost)
  assert.deepEqual(
    judge(briefs[2], [5, 9, 13, 8, 5]).bonuses.map((x) => x.met),
    [true, false],
  )
})

test('reject pre-festival and malformed entries without touching the garden', () => {
  const g = newGame()
  const before = structuredClone(g)
  const draft = [0, 6, 0, 1, 2]
  assert.throws(() => act(g, { type: 'arrange', id: 0, draft }, 1, 1))
  assert.throws(() => act(g, { type: 'exhibit', id: 0 }, 1, 1))
  assert.deepEqual(g, before)
  assert.ok(validGame(g))
  assert.ok(!validGame({ ...g, exhibits: [{ id: 0, draft }] }))
  const entry = { id: 0, draft, shown: draft, best: draft }
  const invalid = [
    null,
    {},
    '0',
    [null],
    [entry, entry],
    [{ ...entry, id: 8 }],
    [{ ...entry, id: '0' }],
    [{ ...entry, shown: undefined }],
    [{ ...entry, best: undefined }],
    [{ ...entry, best: [0, 0, 6, 6, 2] }],
    [{ ...entry, shown: emptyDraft() }],
    [{ ...entry, shown: [0, 6, 7, 1, 11] }],
    [{ ...entry, best: [0, 6, 0, 1, 13] }],
  ]
  for (const x of invalid) assert.equal(validExhibits(x), false)
  assert.ok(validExhibits([entry]))
  for (const bad of [
    [],
    [0, 1],
    [...draft, 2],
    Array(5),
    ...[-1, 0.1, '0', 14, NaN, 15, {}].map((x) => [x, 0, 6, 1, 2]),
  ]) {
    assert.throws(() => judge(briefs[0], bad as Draft))
    assert.equal(validExhibits([{ ...entry, draft: bad as Draft }]), false)
  }
})

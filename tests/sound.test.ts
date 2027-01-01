import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cuts, pendingCue, voiceFor } from '../src/samples.ts'

test('a fresh delivery survives queued taps while decoding without extending the 80 ms deadline', () => {
  const plant = pendingCue(undefined, 'plant', 1)
  const order = pendingCue(plant, 'order', 21)
  assert.equal(order.key, 'order')
  assert.equal(pendingCue(order, 'care', 100), order)
  assert.deepEqual(pendingCue(order, 'pluck', 101), { key: 'pluck', at: 101 })
})

test('rapid tending leaves room for a harvest and a delivery within six voices', () => {
  assert.equal(voiceFor('care', 0, 0.039), undefined)
  assert.ok(voiceFor('care', 0, 0.04))
  assert.equal(voiceFor('water', 4, 1), undefined)
  assert.equal(voiceFor('pluck', 4, 1)?.start, cuts.pluck[0])
  assert.equal(voiceFor('pluck', 5, 1), undefined)
  assert.equal(voiceFor('order', 5, 1)?.start, cuts.order[0])
  assert.equal(voiceFor('order', 6, 1), undefined)
})

test('care uses the water sound at lower gain and leaves the harvest cue distinct', () => {
  const water = voiceFor('water', 0, 1)!
  const care = voiceFor('care', 0, 1)!
  assert.equal(care.start, water.start)
  assert.notEqual(care.start, cuts.pluck[0])
  assert.ok(care.level < water.level && care.rate > water.rate)
})

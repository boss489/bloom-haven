import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blossom, ripeSoil, soil, wetSoil } from '../src/art.ts'
import { act, crops, growSeconds, newGame } from '../src/engine.ts'
import { plot, plotState } from '../src/views.ts'

test('each flower opens from its saved deadline at all four greenhouse speeds', () => {
  const g = newGame()
  const ready = 100_000
  for (const crop of crops.keys()) {
    g.plots[3] = { crop, ready }
    for (g.greenhouse = 0; g.greenhouse <= 3; g.greenhouse++) {
      const before = structuredClone(g)
      const duration = growSeconds(g, crop) * 1000
      const bud = ready - Math.floor((duration * 2) / 3)
      const opening = ready - Math.floor(duration / 3)
      const times = [ready - duration, bud - 1, bud, opening - 1, opening, ready - 1, ready]
      const states = times.map((now) => plotState(g, now, 3))
      assert.deepEqual(states.map((s) => s.phase), [
        'sprout', 'sprout', 'bud', 'bud', 'opening', 'opening', 'ripe',
      ])
      const head = blossom(crop)
      for (const state of states) {
        const html = plot(3, state)
        const ripe = state.phase === 'ripe'
        assert.ok(html.includes(ripe ? ripeSoil : wetSoil))
        assert.equal(html.split(head).length - 1, ripe ? 3 : state.phase === 'opening' ? 1 : 0)
        assert.equal(html.includes('class="glint"'), ripe)
        assert.equal(html.includes('<small>' + state.seconds + '초</small>'), !ripe)
      }
      assert.deepEqual(g, before)
    }
  }
})

test('dry beds wait for water, care advances the art, and only picking adds stock', () => {
  const g = newGame()
  const tap = () => act(g, { type: 'plot', id: 3 }, 1000, 1)
  const phase = () => plotState(g, 1000, 3).phase
  assert.equal(phase(), 'empty')
  tap()
  const dry = plotState(g, 900_000, 3)
  assert.equal(dry.phase, 'dry')
  assert.ok(plot(3, dry).includes(soil))
  assert.match(plot(3, dry), /물 주기/)
  for (const expected of ['sprout', 'sprout', 'bud', 'opening', 'ripe']) {
    tap()
    assert.equal(phase(), expected)
    assert.equal(g.stock[0], 0)
  }
  tap()
  assert.equal(phase(), 'empty')
  assert.equal(g.stock[0], 1)
  assert.equal(g.harvested[0], 1)
})

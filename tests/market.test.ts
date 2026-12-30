import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MockBillingProvider,
  MockRewardedAd,
  grant,
  newMarket,
  products,
  validMarket,
  equip,
  adLimit,
  adValue,
} from '../src/market.ts'
test('mock billing: cancel, fail, interrupted fulfilment, restore, duplicates', () => {
  const m = newMarket(),
    w = { coins: 0, gems: 0 },
    store = new MockBillingProvider()
  const sku = products[0].sku
  for (const r of ['failure', 'cancel'] as const) assert.throws(() => store.buy(m, sku, r))
  assert.deepEqual(m, newMarket())
  assert.throws(() => store.buy(m, 'bad', 'success'))
  const first = store.buy(m, sku, 'success')
  const copy = structuredClone(m)
  assert.equal(validMarket(copy), true)
  assert.throws(() => grant(copy, w, { ...first, id: 'invalid' }))
  assert.equal(grant(copy, w, store.restore(copy)[0]), true)
  assert.equal(grant(copy, w, store.buy(copy, sku, 'success')), false)
  assert.equal(grant(copy, w, store.restore(copy)[0]), false)
  assert.deepEqual(w, { coins: 100, gems: 30 })
  assert.ok(validMarket(copy))
  copy.grants.push(first.id)
  assert.equal(validMarket(copy), false)
})
test('mock ad replay, daily limit and rollback', () => {
  const m = newMarket(),
    w = { coins: 1, gems: 2 },
    ad = new MockRewardedAd(),
    t = ad.prepare(m, 7)
  for (const r of ['cancel', 'failure'] as const) assert.throws(() => ad.complete(m, w, 7, t, r))
  assert.deepEqual(m, newMarket())
  ad.complete(m, w, 7, t, 'success')
  assert.throws(() => ad.complete(m, w, 7, t, 'success'))
  for (let i = 1; i < adLimit; i++) ad.complete(m, w, 7, ad.prepare(m, 7), 'success')
  assert.equal(w.coins, 1 + adLimit * adValue)
  assert.throws(() => ad.prepare(m, 7))
  assert.throws(() => ad.prepare(m, 6))
  assert.throws(() => ad.complete(m, w, 8, t, 'success'))
  ad.complete(m, w, 8, ad.prepare(m, 8), 'success')
  assert.ok(validMarket(m))
})
test('decoration costs gems once, selection survives', () => {
  const m = newMarket(),
    w = { coins: 0, gems: 6 }
  assert.throws(() => equip(m, w, 3))
  equip(m, w, 1)
  equip(m, w, 0)
  equip(m, w, 1)
  assert.equal(w.gems, 0)
  assert.equal(m.decor, 1)
  assert.ok(validMarket(m))
})

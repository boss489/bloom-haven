import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, Vault } from '../src/vault.ts'
import {
  equip,
  grant,
  MockBillingProvider,
  MockRewardedAd,
  newMarket,
  products,
  validMarket,
} from '../src/market.ts'

const KEY = 'game'
const BACKUP = KEY + '.backup'
const HOUR = 3_600_000
const DAY = 24 * HOUR
const start = Date.UTC(2026, 11, 29, 14, 59, 59) // 23:59:59 KST
const create = () => ({ coins: 12, crop: 2, decor: [1, 2], claimed: [] as string[] })
type Sample = ReturnType<typeof create>

function valid(x: unknown): x is Sample {
  const d = x as Sample
  return (
    Number.isSafeInteger(d.coins) &&
    d.coins >= 0 &&
    Number.isSafeInteger(d.crop) &&
    Array.isArray(d.decor) &&
    Array.isArray(d.claimed)
  )
}

class MemoryStorage implements Storage {
  values = new Map<string, string>()
  failRead = false
  failKey = ''
  get length() {
    return this.values.size
  }
  key(i: number) {
    return [...this.values.keys()][i] ?? null
  }
  getItem(k: string) {
    if (this.failRead) throw Error('SecurityError')
    return this.values.get(k) ?? null
  }
  setItem(k: string, v: string) {
    if (k === this.failKey) throw Error('QuotaExceededError')
    this.values.set(k, v)
  }
  removeItem(k: string) {
    this.values.delete(k)
  }
  clear() {
    this.values.clear()
  }
}

function setup() {
  const storage = new MemoryStorage()
  const vault = new Vault(storage, KEY, valid)
  const { data, clock, status } = vault.load(create, start)
  assert.equal(status, 'new')
  assert.equal(vault.save(data, clock), 'ok')
  return { storage, vault, data, clock }
}

test('Restores selections, inventory, currency and receipts from the same revision', () => {
  const { data, clock, vault, storage } = setup()
  data.crop = 6
  data.coins = 87
  data.decor.push(3)
  data.claimed.push('order-1')
  assert.equal(vault.save(data, clock), 'ok')
  assert.equal(storage.getItem(KEY), storage.getItem(BACKUP))
  const next = new Vault(storage, KEY, valid).load(create, start)
  assert.equal(next.status, 'ok')
  assert.deepEqual(next.data, data)
  assert.notEqual(next.data, data)
})

test('A malformed save, checksum failure or missing key falls back to its intact mirror', () => {
  const { storage, vault, data, clock } = setup()
  data.coins = 99
  vault.save(data, clock)
  const original = storage.getItem(KEY)!
  const edited = JSON.parse(original)
  edited.data.coins = 999
  for (const bad of ['{', 'null', '', JSON.stringify(edited), null]) {
    if (bad === null) storage.removeItem(KEY)
    else storage.setItem(KEY, bad)
    const next = vault.load(create, start)
    assert.equal(next.status, 'recovered')
    assert.equal(next.data.coins, 99)
    assert.equal(vault.save(next.data, next.clock), 'ok')
    assert.equal(storage.getItem(KEY), storage.getItem(BACKUP))
  }
})

test('Both broken or unknown-version saves remain untouched, including during autosave', () => {
  const { storage, vault } = setup()
  const future = JSON.parse(storage.getItem(KEY)!)
  future.version = 80
  storage.setItem(KEY, JSON.stringify(future))
  storage.setItem(BACKUP, 'bad JSON')
  const result = vault.load(create, start + HOUR)
  assert.equal(result.status, 'corrupt')
  assert.equal(result.clock.pending, 0)
  assert.equal(vault.save(result.data, result.clock), 'unavailable')
  assert.equal(storage.getItem(KEY), JSON.stringify(future))
  assert.equal(storage.getItem(BACKUP), 'bad JSON')
})

test('Invalid model or clock cannot overwrite a valid save', () => {
  const { storage, vault, clock, data } = setup()
  const original = storage.getItem(KEY)
  assert.equal(vault.save({ ...data, coins: -1 }, clock), 'unavailable')
  assert.equal(vault.save(data, { ...clock, pending: 81 }), 'unavailable')
  assert.equal(vault.save(data, { ...clock, day: clock.day + 1 }), 'unavailable')
  assert.equal(vault.save(data, { ...clock, civil: NaN }), 'unavailable')
  assert.equal(storage.getItem(KEY), original)
})

test('Storage disabled, blocked reads and write quotas degrade without resetting a save', () => {
  const { storage, vault, data, clock } = setup()
  assert.equal(new Vault(null, KEY, valid).load(create, start).status, 'unavailable')
  storage.failKey = KEY
  data.coins = 37
  assert.equal(vault.save(data, clock), 'unavailable')
  assert.equal(vault.load(create, start).data.coins, 12)
  storage.failRead = true
  assert.equal(vault.load(create, start).status, 'unavailable')
  storage.failRead = false
  assert.equal(vault.save(data, clock), 'unavailable')
  assert.equal(vault.load(create, start).data.coins, 12)
})

test('Interrupted second write recovers the newest complete revision in either slot', () => {
  const { storage, vault, data, clock } = setup()
  data.coins = 47
  data.claimed.push('pack-4')
  storage.failKey = BACKUP
  assert.equal(vault.save(data, clock), 'unavailable')
  storage.failKey = ''
  const a = storage.getItem(KEY)!
  const b = storage.getItem(BACKUP)!
  assert.notEqual(a, b)
  assert.deepEqual(vault.load(create, start).data, data)
  storage.setItem(KEY, b)
  storage.setItem(BACKUP, a)
  const result = vault.load(create, start)
  assert.equal(result.status, 'recovered')
  assert.deepEqual(result.data, data)
  assert.equal(vault.save(result.data, result.clock), 'ok')
})

test('Only one tab can spend a given save revision, even when both start with pending coins', () => {
  const { storage, vault } = setup()
  const other = new Vault(storage, KEY, valid)
  const x = vault.load(create, start + HOUR)
  const y = other.load(create, start + HOUR)
  for (const state of [x, y]) {
    state.data.coins += state.clock.pending
    state.clock.pending = 0
  }
  assert.equal(vault.save(x.data, x.clock), 'ok')
  assert.equal(other.save(y.data, y.clock), 'conflict')
  const z = other.load(create, start + HOUR)
  assert.equal(z.clock.pending, 0)
  assert.equal(z.data.coins, 32)
  storage.clear()
  assert.equal(other.save(z.data, z.clock), 'conflict')
})

test('Offline coins start at three full minutes and stay capped across repeated visits', () => {
  const { vault, clock } = setup()
  for (const [elapsed, expected] of [
    [179999, 0],
    [180000, 1],
    [HOUR, 20],
    [12 * HOUR, 80],
    [2 * DAY, 80],
  ]) {
    const { clock: c } = vault.load(create, start + elapsed)
    assert.equal(c.pending, expected)
    assert.equal(c.now, start + Math.min(elapsed, 4 * HOUR))
    assert.equal(c.warning, false)
  }
  const saved = vault.load(create, start + 5 * HOUR)
  vault.save(saved.data, saved.clock)
  const next = vault.load(create, start + 8 * HOUR)
  assert.equal(next.clock.pending, 80)
  assert.equal(next.clock.day, clock.day + 1)
  assert.equal(next.clock.now, start + 7 * HOUR)
})

test('KST midnight renews once. Foreground play never accrues passive income or loses fractions', () => {
  const { clock } = setup()
  const before = clock.day
  for (let i = 1; i <= 2000; ++i) {
    advance(clock, start + Math.floor(i / 2), 0.5)
    assert.equal(clock.day, i === 2000 ? before + 1 : before)
  }
  advance(clock, start + HOUR + 1000, HOUR)
  assert.equal(clock.pending, 0)
  assert.equal(clock.now, start + 1000 + HOUR)
  assert.equal(clock.warning, false)
})

test('Rolling back across a claimed interval cannot reissue income, growth or daily orders', () => {
  const { vault } = setup()
  const first = vault.load(create, start + HOUR)
  first.data.coins += first.clock.pending
  first.clock.pending = 0
  vault.save(first.data, first.clock)
  for (const t of [start, start + HOUR, start - DAY, start + HOUR]) {
    const again = vault.load(create, t)
    assert.equal(again.clock.warning, true)
    assert.equal(again.clock.pending, 0)
    assert.equal(again.data.coins, 32)
    assert.equal(again.clock.now, first.clock.now)
    assert.equal(again.clock.day, first.clock.day)
    vault.save(again.data, again.clock)
  }
})

test('Large forward leaps are quarantined across reloads, with active play still available', () => {
  const { vault, clock } = setup()
  let wall = start + 100 * DAY
  const { data, clock: c } = vault.load(create, wall)
  assert.equal(c.now, start + 4 * HOUR)
  assert.equal(c.pending, 0)
  assert.equal(c.day, clock.day + 1)
  assert.equal(c.warning, true)
  vault.save(data, c)
  wall += 100 * DAY
  const next = vault.load(create, wall)
  assert.equal(next.clock.pending, 0)
  assert.equal(next.clock.day, c.day)
  assert.equal(next.clock.now, c.now)
  advance(next.clock, wall + 60_000, 60_000)
  assert.equal(next.clock.warning, false)
  assert.equal(next.clock.now, c.now + 60_000)
  vault.save(next.data, next.clock)
  assert.equal(vault.load(create, wall + 60_000 + HOUR).clock.pending, 20)
})

test('Live wall-clock jumps do not count toward growth or daily rewards', () => {
  const { clock } = setup()
  const before = clock.day
  advance(clock, start + DAY, 30)
  advance(clock, start, 50)
  advance(clock, start, Number.NaN)
  advance(clock, start, -500)
  assert.equal(clock.now, start + 80)
  assert.equal(clock.day, before)
  assert.equal(clock.pending, 0)
  assert.equal(clock.warning, true)
})

test('Interrupted mock purchase restores once, even after mirror recovery and an ad replay', () => {
  const storage = new MemoryStorage()
  const billing = new MockBillingProvider()
  const ad = new MockRewardedAd()
  const initial = () => ({ market: newMarket(), coins: 0, gems: 0 })
  type Shop = ReturnType<typeof initial>
  const isShop = (x: unknown): x is Shop => validMarket((x as Shop).market)
  const vault = new Vault(storage, KEY, isShop)
  const first = vault.load(initial, start)
  const sku = products[0].sku
  billing.buy(first.data.market, sku, 'success')
  assert.equal(vault.save(first.data, first.clock), 'ok')

  const { data, clock } = vault.load(initial, start)
  const purchase = billing.restore(data.market)[0]
  assert.equal(grant(data.market, data, purchase), true)
  equip(data.market, data, 1)
  const ticket = ad.prepare(data.market, clock.day)
  ad.complete(data.market, data, clock.day, ticket, 'success')
  assert.equal(vault.save(data, clock), 'ok')
  storage.removeItem(KEY)
  const next = vault.load(initial, start)
  assert.equal(next.status, 'recovered')
  const m = next.data.market
  assert.equal(m.decor, 1)
  assert.equal(grant(m, next.data, billing.restore(m)[0]), false)
  assert.throws(() => ad.complete(m, next.data, next.clock.day, ticket, 'success'))
  assert.deepEqual(next.data, data)
})

test('Memory-only play leaves both mirrors intact when the game validator throws', () => {
  const { storage } = setup()
  const original = [...storage.values]
  const badVersion = new Vault(storage, KEY, (_x: unknown): _x is Sample => {
    throw Error('Unsupported model')
  })
  const { data, status, clock } = badVersion.load(create, start + DAY)
  assert.equal(status, 'corrupt')
  data.coins += 10
  assert.equal(badVersion.save(data, clock), 'unavailable')
  assert.deepEqual([...storage.values], original)
})

test('Switching the primary between writes is detected before replacing the mirror', () => {
  const { storage, vault, clock, data } = setup()
  const before = storage.getItem(BACKUP)
  const write = storage.setItem.bind(storage)
  storage.setItem = (key, value) => {
    write(key, value)
    if (key === KEY) write(key, 'concurrent write')
  }
  data.coins++
  assert.equal(vault.save(data, clock), 'conflict')
  assert.equal(storage.getItem(BACKUP), before)
})

test('Repeated four-hour advances with no active play do not reissue claimed coins', () => {
  const { vault } = setup()
  let wall = start
  const collect = (playMs: number) => {
    wall += 4 * HOUR
    const { data, clock } = vault.load(create, wall)
    const coins = clock.pending
    data.coins += coins
    clock.pending = 0
    wall += playMs
    advance(clock, wall, playMs)
    assert.equal(vault.save(data, clock), 'ok')
    return coins
  }
  assert.equal(collect(0), 80)
  for (let i = 0; i < 8; i++) assert.equal(collect(0), 0)
  assert.equal(collect(249), 0)
  assert.equal(collect(1), 0)
  assert.equal(collect(5_000), 1)
  assert.equal(collect(20_000), 20)
  assert.equal(collect(0), 80)
  assert.equal(vault.load(create, wall).data.coins, 12 + 80 + 1 + 20 + 80)
})

test('Early v1 clock snapshots preserve unclaimed rewards without overfilling credit', () => {
  const { vault, data, clock } = setup()
  delete clock.creditMs
  clock.pending = 29
  assert.equal(vault.save(data, clock), 'ok')
  assert.equal(vault.load(create, start).clock.creditMs, (80 - 29) * 250)
  const next = vault.load(create, start + 12 * HOUR)
  assert.equal(next.clock.pending, 80)
  assert.equal(next.clock.creditMs, 0)
  assert.equal(vault.save(next.data, { ...next.clock, creditMs: 20001 }), 'unavailable')
})

test('Consecutive offline date changes cannot reset daily ads or orders without active play', () => {
  const { vault, clock } = setup()
  const ad = new MockRewardedAd()
  const market = newMarket()
  const wallet = { coins: 0, gems: 0 }
  const first = clock.day + 1
  let wall = start - 12 * HOUR
  for (let i = 0; i < 4; i++) {
    wall += DAY
    const next = vault.load(create, wall)
    assert.equal(next.clock.day, first)
    if (!i) {
      for (let j = 0; j < 3; j++) {
        const ticket = ad.prepare(market, next.clock.day)
        ad.complete(market, wallet, next.clock.day, ticket, 'success')
      }
    }
    assert.throws(() => ad.prepare(market, next.clock.day))
    assert.equal(vault.save(next.data, next.clock), 'ok')
  }
  assert.equal(wallet.coins, 45)
  const held = vault.load(create, wall)
  advance(held.clock, wall + 19_999, 19_999)
  assert.equal(held.clock.day, first)
  assert.equal(vault.save(held.data, held.clock), 'ok')
  const resumed = vault.load(create, wall + 19_999)
  advance(resumed.clock, wall + 20_000, 1)
  assert.equal(resumed.clock.day, first + 1)
  assert.doesNotThrow(() => ad.prepare(market, resumed.clock.day))
  advance(resumed.clock, wall + 40_000, 20_000)
  assert.equal(resumed.clock.day, first + 1)
})

test('A normal active midnight still renews immediately after returning just before midnight', () => {
  const { vault, clock } = setup()
  const next = vault.load(create, start + DAY)
  assert.equal(next.clock.day, clock.day + 1)
  advance(next.clock, start + DAY + 1_000, 1_000)
  assert.equal(next.clock.day, clock.day + 2)
  assert.equal(vault.save(next.data, next.clock), 'ok')
})

test('A 76-hour weekend absence keeps the next KST midnight aligned and grants only one renewal', () => {
  const friday = Date.UTC(2026, 11, 25, 11) // 20:00 KST
  const tuesday = friday + 76 * HOUR // 00:00 KST
  const vault = new Vault(new MemoryStorage(), KEY, valid)
  const first = vault.load(create, friday)
  vault.save(first.data, first.clock)
  const { clock, data } = vault.load(create, tuesday)
  const day = first.clock.day + 1
  assert.equal(clock.day, day)
  assert.equal(clock.now, friday + 4 * HOUR)
  assert.equal(clock.pending, 0)
  assert.equal(clock.civil, tuesday)
  advance(clock, tuesday + 60_000, 60_000)
  assert.equal(clock.warning, false)
  assert.equal(vault.save(data, clock), 'ok')
  const beforeMidnight = vault.load(create, tuesday + DAY - 1)
  assert.equal(beforeMidnight.clock.day, day)
  advance(beforeMidnight.clock, tuesday + DAY, 1)
  assert.equal(beforeMidnight.clock.day, day + 1)
  assert.equal(vault.save(data, beforeMidnight.clock), 'ok')
})

test('A second near-midnight date jump cannot unlock a fresh ad set after one active second', () => {
  const { vault } = setup()
  const first = vault.load(create, start + DAY)
  vault.save(first.data, first.clock)
  const next = vault.load(create, start + 2 * DAY)
  advance(next.clock, start + 2 * DAY + 1_000, 1_000)
  assert.equal(next.clock.day, first.clock.day)
  advance(next.clock, start + 2 * DAY + 20_000, 19_000)
  assert.equal(next.clock.day, first.clock.day + 1)
})

test('Older v1 saves with wall-clock drift regain KST phase without extra rewards', () => {
  const { vault, data, clock } = setup()
  delete clock.dayWaitMs
  delete clock.skippedDays
  delete clock.deferredDay
  clock.last = clock.high = start + 76 * HOUR
  assert.equal(vault.save(data, clock), 'ok')
  const next = vault.load(create, clock.high)
  assert.equal(next.clock.civil, clock.high)
  assert.equal(next.clock.pending, 0)
  assert.equal(next.clock.day, clock.day)
  assert.equal(vault.save(data, { ...next.clock, dayWaitMs: 20001 }), 'unavailable')
  assert.equal(vault.save(data, { ...next.clock, skippedDays: -1 }), 'unavailable')
  assert.equal(vault.save(data, next.clock), 'ok')
})

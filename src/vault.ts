// Offline growth and cash use the same four-hour window. Daily orders run on
// a separate clock so a normal overnight break can still cross midnight.
const SECOND = 1_000
const HOUR = 3_600_000
const DAY = 24 * HOUR
const GROWTH_CAP = 4 * HOUR
const COIN_PERIOD = 180 * SECOND
const PENDING_CAP = GROWTH_CAP / COIN_PERIOD
// Only time spent playing can replenish passive income capacity. Store the
// fractional refill in ms so frequent taps and reloads never round it up.
const REFILL_PER_COIN = 250
const MAX_CREDIT = PENDING_CAP * REFILL_PER_COIN
const MAX_ABSENCE = 2 * DAY
const DAY_GUARD = 20 * SECOND
const DRIFT = 3 * SECOND
const RECOVERY = 60 * SECOND
const dayAt = (ms: number) => Math.floor((ms + 9 * HOUR) / DAY)
const integer = (n: unknown, max = Number.MAX_SAFE_INTEGER): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max

export type Clock = {
  now: number
  day: number
  pending: number
  creditMs?: number
  skippedDays?: number
  dayWaitMs?: number
  deferredDay?: boolean
  warning: boolean
  civil: number
  high: number
  last: number
  cooldown: number
  fraction: number
}

function fresh(wall: number): Clock {
  const start = integer(wall) ? wall : 0
  return {
    now: start,
    day: dayAt(start),
    pending: 0,
    creditMs: MAX_CREDIT,
    warning: false,
    skippedDays: 0,
    dayWaitMs: 0,
    deferredDay: false,
    civil: start,
    high: start,
    last: start,
    cooldown: 0,
    fraction: 0,
  }
}

function suspicious(c: Clock) {
  return c.cooldown > 0 || c.last + DRIFT < c.high
}

function validClock(c: Clock) {
  return (
    c != null &&
    integer(c.now) &&
    integer(c.civil) &&
    integer(c.day) &&
    (c.skippedDays === undefined || integer(c.skippedDays, dayAt(c.civil))) &&
    (c.dayWaitMs === undefined || integer(c.dayWaitMs, DAY_GUARD)) &&
    (c.deferredDay === undefined ||
      c.deferredDay === false ||
      (c.deferredDay === true && !!c.skippedDays)) &&
    c.day === dayAt(c.civil) - (c.skippedDays ?? 0) &&
    c.now <= c.civil &&
    (c.creditMs === undefined || integer(c.creditMs, MAX_CREDIT)) &&
    integer(c.pending, PENDING_CAP) &&
    integer(c.high) &&
    integer(c.last, c.high) &&
    integer(c.cooldown, RECOVERY) &&
    c.warning === suspicious(c) &&
    typeof c.fraction === 'number' &&
    c.fraction >= 0 &&
    c.fraction < 1
  )
}

function observe(c: Clock, wall: number) {
  if (integer(wall)) {
    c.high = Math.max(c.high, wall)
    c.last = wall
  } else {
    c.cooldown = RECOVERY
  }
  c.day = dayAt(c.civil) - (c.skippedDays ?? 0)
  c.warning = suspicious(c)
}

function credit(c: Clock) {
  // Early v1 snapshots did not track the budget separately.
  return c.creditMs ?? (PENDING_CAP - c.pending) * REFILL_PER_COIN
}

// Count skipped whole days separately: changing the hour of civil would
// permanently move the Korean midnight boundary after a long absence.
function offlineCalendar(c: Clock, gap: number) {
  const before = dayAt(c.civil)
  c.civil += gap
  const passed = dayAt(c.civil) - before
  if (!passed) return
  const repeated = (c.dayWaitMs ?? 0) > 0
  const allowed = repeated ? 0 : gap > MAX_ABSENCE ? 1 : passed
  c.skippedDays = (c.skippedDays ?? 0) + passed - allowed
  c.deferredDay = repeated
  if (!repeated) c.dayWaitMs = DAY_GUARD
}

function activeCalendar(c: Clock, delta: number) {
  const before = dayAt(c.civil)
  c.civil += delta
  c.dayWaitMs = Math.max(0, (c.dayWaitMs ?? 0) - delta)
  if (dayAt(c.civil) !== before) {
    // Normal active midnight always renews. Only quarantine consecutive
    // offline jumps, including ones landing a fraction before midnight.
    if (c.deferredDay && c.dayWaitMs) {
      c.skippedDays = (c.skippedDays ?? 0) + 1
      return
    }
    c.deferredDay = false
    c.dayWaitMs = DAY_GUARD
  } else if (c.deferredDay && !c.dayWaitMs && !c.warning) {
    // Collapse all the withheld days into one renewal after real play.
    c.skippedDays = (c.skippedDays ?? 0) - 1
    c.deferredDay = false
    c.dayWaitMs = DAY_GUARD
  }
}

// Re-align the next midnight without replaying days in a quarantined gap.
function alignCalendar(c: Clock) {
  if (c.high > c.civil) {
    c.civil = c.high
    c.skippedDays = dayAt(c.civil) - c.day
  }
}

function resume(c: Clock, wall: number) {
  if (c.skippedDays === undefined && !c.warning) alignCalendar(c)
  c.creditMs = credit(c)
  if (integer(wall)) {
    const gap = wall - c.high
    if (gap > MAX_ABSENCE) {
      // A very long absence is indistinguishable from a date change. Let
      // flowers finish and open one new day, but do not mint passive cash.
      if (!c.warning) {
        c.now += GROWTH_CAP
        offlineCalendar(c, gap)
      }
      c.cooldown = RECOVERY
    } else if (gap < -DRIFT) {
      c.cooldown = RECOVERY
    } else if (!c.warning && gap > 0) {
      offlineCalendar(c, gap)
      c.now += Math.min(gap, GROWTH_CAP)
      const available = c.creditMs
      const earned = Math.min(
        PENDING_CAP - c.pending,
        Math.floor(available / REFILL_PER_COIN),
        Math.floor(gap / COIN_PERIOD),
      )
      c.creditMs = available - earned * REFILL_PER_COIN
      c.pending += earned
    }
  }
  observe(c, wall)
}

// Use performance.now() differences here. A wall-clock change during live
// play can never mature a crop or complete an event on its own.
export function advance(c: Clock, wall: number, elapsed: number) {
  const elapsedMs = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : 0
  const total = c.fraction + Math.min(elapsedMs, GROWTH_CAP)
  const delta = Math.floor(total)
  c.fraction = total - delta
  const wasWarning = c.warning
  const jump = Math.abs(wall - c.last - delta) > DRIFT
  c.cooldown = jump ? RECOVERY : Math.max(0, c.cooldown - delta)
  c.creditMs = Math.min(MAX_CREDIT, credit(c) + delta)
  activeCalendar(c, delta)
  c.now += delta
  observe(c, wall)
  if (wasWarning && !c.warning) alignCalendar(c)
}

// This is a corruption check, not authentication. The server must verify
// ownership and transaction history before any real purchases are enabled.
function checksum(raw: string): number {
  let sum = 2166136261
  for (let i = 0; i < raw.length; i++) {
    sum = Math.imul(sum ^ raw.charCodeAt(i), 16777619)
  }
  return sum >>> 0
}

type Snapshot<T> = {
  version: 1
  revision: number
  data: T
  clock: Clock
}

function encode<T>(value: Snapshot<T>) {
  return JSON.stringify({ ...value, checksum: checksum(JSON.stringify(value)) })
}

type Pair = [string | null, string | null]
type Load<T> = {
  data: T
  clock: Clock
  status: 'new' | 'ok' | 'recovered' | 'corrupt' | 'unavailable'
}

const same = (a: Pair, b: Pair) => a[0] === b[0] && a[1] === b[1]

export class Vault<T> {
  private storage: Storage | null
  private key: string
  private validate: (data: unknown) => data is T
  private expected: Pair | null = null
  private revision = 0

  constructor(storage: Storage | null, key: string, validate: (data: unknown) => data is T) {
    this.storage = storage
    this.key = key
    this.validate = validate
  }

  private read(): Pair {
    if (!this.storage) throw Error('Storage unavailable')
    return [this.storage.getItem(this.key), this.storage.getItem(this.key + '.backup')]
  }

  private decode(raw: string | null): Snapshot<T> | null {
    if (raw === null) return null
    try {
      const value = JSON.parse(raw)
      const { version, revision, data, clock } = value
      if (version !== 1 || !integer(revision) || !revision || !validClock(clock)) return null
      if (checksum(JSON.stringify({ version, revision, data, clock })) !== value.checksum) return null
      if (!this.validate(data)) return null
      return { version, revision, data, clock }
    } catch {
      return null
    }
  }

  load(create: () => T, wall: number): Load<T> {
    this.expected = null
    this.revision = 0
    let pair: Pair
    try {
      pair = this.read()
    } catch {
      return { status: 'unavailable', data: create(), clock: fresh(wall) }
    }

    if (pair[0] === null && pair[1] === null) {
      this.expected = pair
      return { status: 'new', data: create(), clock: fresh(wall) }
    }
    const a = this.decode(pair[0])
    const b = this.decode(pair[1])
    const latest = a && (!b || a.revision >= b.revision) ? a : b
    if (!latest) {
      // Keep both originals for recovery. Never autosave the new game over them.
      return { status: 'corrupt', data: create(), clock: fresh(wall) }
    }
    this.expected = pair
    this.revision = latest.revision
    resume(latest.clock, wall)
    const status = pair[0] === pair[1] ? 'ok' : 'recovered'
    return { status, data: latest.data, clock: latest.clock }
  }

  save(data: T, clock: Clock): 'ok' | 'conflict' | 'unavailable' {
    if (!this.expected || !this.storage) return 'unavailable'
    try {
      // Compare both original byte strings, even when this tab started from
      // a damaged backup or another tab wrote a different copy of this revision.
      if (!same(this.expected, this.read())) return 'conflict'
      const revision = this.revision + 1
      const raw = encode({ version: 1, revision, data, clock })
      if (!this.decode(raw)) return 'unavailable'
      this.storage.setItem(this.key, raw)
      this.expected = [raw, this.expected[1]]
      this.revision = revision
      if (!same(this.expected, this.read())) return 'conflict'
      this.storage.setItem(this.key + '.backup', raw)
      this.expected = [raw, raw]
      return same(this.expected, this.read()) ? 'ok' : 'conflict'
    } catch {
      return 'unavailable'
    }
  }
}

import { crops, type Game, type Need } from './engine.ts'
import { plan, requirements, shortages } from './planting.ts'

// Keep the garden counts independent of the order. A dry bed isn't growing yet.
export function beds(g: Game, now: number) {
  const ripe: number[] = [],
    dry: number[] = [],
    empty: number[] = [],
    growing: number[] = []
  g.plots.forEach((p, i) => {
    const group = !p ? empty : !p.ready ? dry : p.ready <= now ? ripe : growing
    group.push(i)
  })
  return { ripe, dry, empty, growing }
}

// Actual deadlines, not seed estimates. Earlier beds appear first; dry
// seedlings have no harvest deadline until the player waters them.
export function harvestSchedule(g: Game, now: number) {
  const byCrop = new Map<number, {
    crop: number; dry: number; ripe: number; growing: number; next: number | null; last: number | null
  }>()
  for (const p of g.plots) {
    if (!p) continue
    const line = byCrop.get(p.crop) ?? { crop: p.crop, dry: 0, ripe: 0, growing: 0, next: null, last: null }
    if (!p.ready) line.dry++
    else if (p.ready <= now) line.ripe++
    else {
      const seconds = Math.ceil((p.ready - now) / 1000)
      line.growing++
      line.next = Math.min(line.next ?? seconds, seconds)
      line.last = Math.max(line.last ?? seconds, seconds)
    }
    byCrop.set(p.crop, line)
  }
  const due = (line: { ripe: number; next: number | null }) =>
    line.ripe ? 0 : line.next ?? Number.MAX_SAFE_INTEGER
  return [...byCrop.values()].sort((a, b) => due(a) - due(b) || a.crop - b.crop)
}

export function ingredients(g: Game, needs: Need[]) {
  const required = requirements(g, needs)
  const missing = shortages(g, needs)
  const planted = crops.map(() => 0)
  for (const p of g.plots) if (p) planted[p.crop]++
  return crops.flatMap((_, id) =>
    required[id]
      ? [{ id, need: required[id], stock: g.stock[id], planted: planted[id], missing: missing[id] }]
      : [],
  )
}

export function nextStep(g: Game, now: number, needs: Need[]) {
  const { ripe, dry, growing, empty } = beds(g, now)
  const required = requirements(g, needs)
  // Reserve only the stems still due. Prefer open blooms, then the plants closest
  // to blooming, so a spare dry seed never displaces a flower ready to harvest.
  const left = required.map((n, id) => n - g.stock[id])
  const needed = (i: number) => {
    const id = g.plots[i]!.crop
    if (left[id] <= 0) return false
    left[id]--
    return true
  }
  const harvest = ripe.filter(needed)
  if (harvest.length) return { kind: 'harvest', ids: harvest } as const
  const care = growing.sort((a, b) => g.plots[a]!.ready - g.plots[b]!.ready).filter(needed)
  const water = dry.filter(needed)
  const batch = plan(g, needs)
  if (batch.seeds.length && g.shop && batch.cost <= g.coins) return { kind: 'plan', batch } as const
  if (water.length) return { kind: 'water', ids: water } as const
  if (batch.seeds.length) {
    const crop = batch.seeds.find((id) => crops[id].cost <= g.coins)
    if (crop !== undefined) {
      if (crop !== g.selected) return { kind: 'select', crop } as const
      return { kind: 'plant', ids: [empty[0]], crop } as const
    }
    if (!care.length) return { kind: 'funds', crop: batch.seeds[0] } as const
  }
  if (care.length) return { kind: 'care', ids: [care[0]] } as const
  if (batch.remaining) return { kind: 'full' } as const
  const tie = needs.find(({ id, count }) => id >= crops.length && g.stock[id] < count)
  if (tie) return { kind: 'tie', id: tie.id, count: tie.count - g.stock[tie.id] } as const
  return { kind: 'deliver' } as const
}

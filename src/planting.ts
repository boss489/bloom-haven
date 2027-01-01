import { crops, bouquets, act, type Game, type Need } from './engine.ts'

// The same flower may be needed loose and in more than one recipe.
export function requirements(g: Game, needs: Need[]) {
  const required = g.stock.map(() => 0)
  for (const { id, count } of needs) {
    required[id] += count
    if (id >= crops.length) {
      const missing = Math.max(0, count - g.stock[id])
      for (const part of bouquets[id - crops.length].needs) required[part.id] += missing * part.count
    }
  }
  return required
}

// Only warn about stock an unrelated action would divert from this order.
// Making a missing bouquet converts its reserved stems into the requested item.
export function atRisk(g: Game, needs: Need[], type: 'craft' | 'sell', id: number) {
  const required = requirements(g, needs)
  if (type === 'craft' && g.stock[id] < required[id]) return []
  const used = type === 'sell' ? [{ id, count: 1 }] : bouquets[id - crops.length].needs
  if (used.some((n) => g.stock[n.id] < n.count)) return []
  return used.flatMap(({ id, count }) => {
    const surplus = Math.max(0, g.stock[id] - required[id])
    return count > surplus ? [{ id, count: count - surplus }] : []
  })
}

export function shortages(g: Game, needs: Need[]) {
  const required = requirements(g, needs).slice(0, crops.length)
  for (const p of g.plots) if (p) required[p.crop]--
  return required.map((n, id) => Math.max(0, n - g.stock[id]))
}

export function plan(g: Game, needs: Need[]) {
  const free: number[] = []
  g.plots.forEach((p, i) => {
    if (!p) free.push(i)
  })
  const missing = shortages(g, needs).flatMap((n, id) => Array(n).fill(id) as number[])
  const seeds = missing.slice(0, free.length)
  return {
    seeds,
    free,
    remaining: missing.length - seeds.length,
    cost: seeds.reduce((n, id) => n + crops[id].cost, 0),
  }
}
// Bulk planting quotes only the beds the current balance can cover.
export function seedBudget(g: Game, crop = g.selected) {
  const empty = g.plots.flatMap((plot, id) => plot ? [] : [id])
  const unit = crops[crop].cost
  const affordable = unit ? Math.floor(g.coins / unit) : empty.length
  const ids = empty.slice(0, Math.min(empty.length, affordable))
  return { ids, empty: empty.length, cost: ids.length * unit }
}
// A batch can deliberately leave beds empty for other flowers. The same quote
// drives the UI and the real action, so a stale request can never overspend.
export function batchQuote(g: Game, requested?: number) {
  const budget = seedBudget(g)
  const max = budget.ids.length
  const count = !max ? 0 : requested === undefined || !Number.isSafeInteger(requested)
    ? max : Math.min(max, Math.max(1, requested))
  const ids = budget.ids.slice(0, count)
  return { ids, max, empty: budget.empty, cost: ids.length * crops[g.selected].cost }
}
export function plantOrder(g: Game, needs: Need[], now: number, day: number) {
  if (!g.shop) throw Error('꽃집을 1단계로 확장하면 주문에 맞춰 심을 수 있어요.')
  const { seeds, free, cost } = plan(g, needs)
  if (!seeds.length) throw Error('지금 심을 수 있는 꽃이 없어요.')
  if (g.coins < cost) throw Error('씨앗값이 부족해요. 보관함에서 꽃을 팔아 보세요.')
  const copy = structuredClone(g)
  seeds.forEach((id, i) => {
    act(copy, { type: 'select', id }, now, day)
    act(copy, { type: 'plot', id: free[i] }, now, day)
  })
  g.plots = copy.plots
  g.coins = copy.coins
  return seeds.length + '칸에 심었어요. 이제 물을 주세요.'
}

import { crops, bouquets, act, type Game, type Need } from './engine.ts'

// The same flower may be needed loose and in more than one recipe.
export function plan(g: Game, needs: Need[]) {
  const required = crops.map(() => 0)
  for (const { id, count } of needs) {
    if (id < crops.length) required[id] += count
    else {
      const missing = Math.max(0, count - g.stock[id])
      for (const part of bouquets[id - crops.length].needs) required[part.id] += missing * part.count
    }
  }
  const free: number[] = []
  g.plots.forEach((p, i) => (p ? required[p.crop]-- : free.push(i)))
  const missing = required.flatMap((n, id) => Array(Math.max(0, n - g.stock[id])).fill(id) as number[])
  const seeds = missing.slice(0, free.length)
  return {
    seeds,
    free,
    remaining: missing.length - seeds.length,
    cost: seeds.reduce((n, id) => n + crops[id].cost, 0),
  }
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

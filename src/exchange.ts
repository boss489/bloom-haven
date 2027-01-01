// A market basket contains actual harvested flowers, not borrowed exhibition
// specimens. Each village asks for a different combination of local varieties.
import { crops, sellPrice, type Game, type Need } from './engine.ts'

export const exchanges = [
  { name: '햇살 장터', total: 4, kinds: 2, local: 4, max: 2, color: '#ecac63' },
  { name: '풍차 바구니', total: 5, kinds: 3, local: 2, max: 2, color: '#a0b86d' },
  { name: '강가 꽃시장', total: 5, kinds: 3, local: 3, max: 2, color: '#72bfd1' },
  { name: '저녁 거리 축제', total: 6, kinds: 4, local: 2, max: 2, color: '#e4a1ae' },
  { name: '별빛 산책길', total: 6, kinds: 4, local: 3, max: 2, color: '#a5a1cc' },
  { name: '달빛 선물시장', total: 7, kinds: 5, local: 2, max: 2, color: '#8195c8' },
] as const

export type ExchangeRecord = { id: number; flowers: number[] }
export type ExchangeAction = { type: 'exchange'; id: number; flowers: number[] }
export const exchangeDone = (g: Game, id: number) => g.exchanges?.find(x => x.id === id)
export const windmillName = '유리꽃 풍차'
// The six unique deliveries are the receipt, including on pre-reward saves.
export const ownsWindmill = (g: Game) =>
  g.exchanges?.length === exchanges.length && exchangeSpent(g) !== null
const validId = (id: number, g: Game) => Number.isInteger(id) && id >= 0 && id < exchanges.length && id <= g.stage
const counts = (flowers: number[]) => {
  const result = new Map<number, number>()
  flowers.forEach(id => result.set(id, (result.get(id) ?? 0) + 1))
  return [...result].map(([id, count]) => ({ id, count }))
}
export function basketShape(id: number, flowers: number[]) {
  const target = exchanges[id]
  const valid = !!target && Array.isArray(flowers) && flowers.length <= target.total &&
    Array.from(flowers).every(c => Number.isInteger(c) && !!crops[c] && crops[c].stage <= id)
  if (!valid) return null
  const needs = counts(flowers)
  const local = flowers.filter(c => crops[c].stage === id).length
  const kinds = needs.length
  const full = flowers.length === target.total && local === target.local && kinds === target.kinds &&
    needs.every(n => n.count <= target.max)
  return { needs, local, kinds, full, total: flowers.length }
}

// Optional reservations are supplied by the order UI. The basket can be planned
// with absent stems, but never silently spends a flower reserved for that order.
export function basketQuote(g: Game, id: number, flowers: number[], reserved: number[] = []) {
  if (!validId(id, g)) return null
  const shape = basketShape(id, flowers)
  if (!shape) return null
  const shortage = shape.needs.flatMap(n => {
    const missing = Math.max(0, n.count - Math.max(0, g.stock[n.id] - (reserved[n.id] ?? 0)))
    return missing ? [{ id: n.id, count: missing }] : []
  })
  const coins = shape.needs.reduce((sum, n) => sum + sellPrice(g, n.id) * n.count, 0)
  return { ...shape, shortage, coins: Math.ceil(coins * 1.25) + 16 + id * 8,
    ready: shape.full && !shortage.length && !exchangeDone(g, id) }
}

export function doExchange(g: Game, a: ExchangeAction) {
  const quote = basketQuote(g, a.id, a.flowers)
  if (!quote || !quote.ready) throw Error('교환 조건과 재고를 다시 확인해 주세요.')
  for (const n of quote.needs) g.stock[n.id] -= n.count
  g.exchanges ??= []
  g.exchanges.push({ id: a.id, flowers: [...a.flowers] })
  g.coins += quote.coins
  return (ownsWindmill(g) ? '배지 완성! ' + windmillName + ' 획득' : '마을 장터 배지 획득') + ' · 코인 +' + quote.coins
}

// Existing saves omit this field. Validate the actual delivered combination,
// and count every recorded basket alongside orders and crafted flowers.
export function exchangeSpent(g: Game): Need[] | null {
  if (g.exchanges === undefined) return []
  if (!Array.isArray(g.exchanges) || g.exchanges.length > exchanges.length) return null
  const spent: Need[] = []
  const seen = new Set<number>()
  for (const r of g.exchanges) {
    if (!r || !validId(r.id, g) || seen.has(r.id)) return null
    const shape = basketShape(r.id, r.flowers)
    if (!shape?.full) return null
    seen.add(r.id)
    spent.push(...shape.needs)
  }
  return spent
}

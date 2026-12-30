export const products = [
  { sku: 'haven.sun', name: '햇살 꾸러미', price: '₩1,100', gems: 30, coins: 100 },
  { sku: 'haven.moon', name: '달빛 꾸러미', price: '₩3,300', gems: 90, coins: 400 },
] as const
export const roofs = [
  { name: '살구빛 기와', color: '#da7249', price: 0 },
  { name: '호숫가 아침', color: '#5e9dbb', price: 6 },
  { name: '보랏빛 저녁', color: '#947ec2', price: 10 },
  { name: '벚꽃 소풍', color: '#ec91a6', price: 14 },
]
export type Wallet = { coins: number; gems: number }
export type Market = {
  decor: number
  owned: number[]
  receipts: string[]
  grants: string[]
  adDay: number
  ads: number
}
export const newMarket = (): Market => ({
  decor: 0,
  owned: [0],
  receipts: [],
  grants: [],
  adDay: -1,
  ads: 0,
})
type Result = 'success' | 'cancel' | 'failure'
export type Receipt = { sku: string; id: string }
function checked(result: Result) {
  if (result === 'cancel') throw Error('취소했어요. 받은 보상은 없어요.')
  if (result !== 'success') throw Error('모의 요청에 실패했어요. 다시 시도해 주세요.')
}
const receipt = (sku: string): Receipt => ({ sku, id: 'mock:single:' + sku })
const product = (sku: string) => {
  const found = products.find((p) => p.sku === sku)
  if (!found) throw Error('알 수 없는 상품이에요.')
  return found
}
// The mock store and granted IDs are separate so interrupted fulfilment can be replayed.
export class MockBillingProvider {
  buy(m: Market, sku: string, result: Result): Receipt {
    product(sku)
    checked(result)
    if (!m.receipts.includes(sku)) m.receipts.push(sku)
    return receipt(sku)
  }
  restore(m: Market): Receipt[] {
    return m.receipts.map(receipt)
  }
}
export function grant(m: Market, w: Wallet, r: Receipt) {
  const p = product(r.sku)
  if (!m.receipts.includes(r.sku) || receipt(r.sku).id !== r.id)
    throw Error('구매 내역을 확인할 수 없어요.')
  if (m.grants.includes(r.id)) return false
  m.grants.push(r.id)
  w.coins += p.coins
  w.gems += p.gems
  return true
}
export const adLimit = 3
export const adValue = 15
export const used = (m: Market, day: number) => (m.adDay === day ? m.ads : 0)
export class MockRewardedAd {
  prepare(m: Market, day: number) {
    if (day < m.adDay || used(m, day) >= adLimit) throw Error('오늘 받을 수 있는 보상을 모두 받았어요.')
    return { day, slot: used(m, day) }
  }
  complete(m: Market, w: Wallet, day: number, ticket: { day: number; slot: number }, result: Result) {
    checked(result)
    const expected = this.prepare(m, day)
    if (ticket.day !== day || ticket.slot !== expected.slot)
      throw Error('이미 받았거나 지난 보상이에요.')
    m.adDay = day
    m.ads = expected.slot + 1
    w.coins += adValue
  }
}
export function equip(m: Market, w: Wallet, id: number) {
  const choice = roofs[id]
  if (!choice || !Number.isInteger(id)) throw Error('꾸미기 아이템을 확인하세요.')
  if (!m.owned.includes(id)) {
    if (w.gems < choice.price) throw Error('보석이 부족해요. 미션과 오늘의 주문으로 모아 보세요.')
    w.gems -= choice.price
    m.owned.push(id)
  }
  m.decor = id
  return choice.name + ' 지붕으로 바꿨어요.'
}
export function validMarket(x: unknown): x is Market {
  if (!x || typeof x !== 'object') return false
  const m = x as Market
  const unique = (a: unknown) => Array.isArray(a) && new Set(a).size === a.length
  return (
    unique(m.owned) &&
    m.owned.includes(0) &&
    m.owned.includes(m.decor) &&
    m.owned.every((id) => Number.isInteger(id) && !!roofs[id]) &&
    unique(m.receipts) &&
    m.receipts.every((s) => products.some((p) => p.sku === s)) &&
    unique(m.grants) &&
    m.grants.every((id) => m.receipts.some((s) => receipt(s).id === id)) &&
    Number.isSafeInteger(m.adDay) &&
    m.adDay >= -1 &&
    Number.isInteger(m.ads) &&
    m.ads >= 0 &&
    m.ads <= adLimit &&
    (m.adDay === -1) === (m.ads === 0)
  )
}

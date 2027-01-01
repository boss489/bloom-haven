import type { Game, Need } from './engine.ts'

type Entry = { name: string; goals: Need[] }
const goal = (id: number, count: number) => ({ id, count })
// Append only: these IDs are recorded as illustrated village stamps.
export const journals: Entry[] = [
  { name: '아침 산책', goals: [goal(0, 3), goal(1, 2)] },
  { name: '햇살 꽃다발', goals: [goal(2, 3), goal(16, 1)] },
  { name: '향기로운 언덕', goals: [goal(3, 3), goal(4, 2)] },
  { name: '풍차에 편지', goals: [goal(1, 3), goal(17, 1)] },
  { name: '물가의 세 가지 꽃', goals: [goal(5, 2), goal(6, 3), goal(7, 2)] },
  { name: '강가 선물', goals: [goal(6, 4), goal(18, 1)] },
  { name: '저녁 노을 산책', goals: [goal(8, 3), goal(9, 2)] },
  { name: '노을 음악회 준비', goals: [goal(4, 2), goal(19, 1)] },
  { name: '별빛 숲 관찰', goals: [goal(10, 2), goal(11, 2), goal(12, 2)] },
  { name: '숲의 선율', goals: [goal(11, 3), goal(20, 1)] },
  { name: '달빛 산책', goals: [goal(13, 3), goal(14, 2)] },
  { name: '달맞이 화관', goals: [goal(14, 3), goal(22, 1)] },
]
export type JournalState = { earned: number[]; active?: { id: number; baseline: number[] } }
export type JournalAction = { type: 'journalStart' | 'journalClaim' | 'journalCancel'; id: number }
export const journalRegion = (id: number) => Math.floor(id / 2)
export const journalReward = (id: number) => 35 + 10 * journalRegion(id)
const total = (g: Game, id: number) =>
  id < g.harvested.length ? g.harvested[id] : g.crafted[id - g.harvested.length]
const validId = (id: unknown, g: Game): id is number =>
  typeof id === 'number' && Number.isInteger(id) && !!journals[id] && journalRegion(id) <= g.stage
export const journalEarned = (g: Game, id: number) => !!g.journal?.earned.includes(id)

export function journalProgress(g: Game) {
  const active = g.journal?.active
  if (!active) return null
  const goals = journals[active.id].goals.map((need, i) => ({
    ...need,
    done: Math.min(need.count, total(g, need.id) - active.baseline[i]),
  }))
  return { id: active.id, goals, ready: goals.every((need) => need.done >= need.count) }
}

export function doJournal(g: Game, a: JournalAction) {
  if (!validId(a.id, g)) throw Error('먼저 해당 마을을 열어 주세요.')
  const earned = g.journal?.earned ?? []
  if (earned.includes(a.id)) throw Error('이미 도장을 받았어요.')
  const active = g.journal?.active
  if (a.type === 'journalStart') {
    if (active) throw Error('진행 중인 일지를 마치거나 중단해 주세요.')
    g.journal = { earned, active: { id: a.id, baseline: journals[a.id].goals.map(n => total(g, n.id)) } }
    return '정원 일지 시작 · 새로 피울 꽃을 가꿔요!'
  }
  if (active?.id !== a.id) throw Error('진행 중인 일지를 다시 확인해 주세요.')
  if (a.type === 'journalCancel') {
    g.journal = { earned }
    return '일지를 중단했어요. 꽃과 재고는 그대로예요.'
  }
  if (!journalProgress(g)!.ready) throw Error('일지 목표를 먼저 달성해 주세요.')
  const coins = journalReward(a.id)
  g.journal = { earned: [...earned, a.id] }
  g.coins += coins
  return '마을 도장 획득 · 코인 +' + coins
}

// Legacy v1 profiles omit this optional field. Claimed entries cannot exceed
// the actual lifetime crop/craft counters. One active baseline is never reset on reload.
export function validJournal(g: Game) {
  const state = g.journal
  if (state === undefined) return true
  if (!state || !Array.isArray(state.earned) || state.earned.length > journals.length ||
    new Set(state.earned).size !== state.earned.length ||
    !state.earned.every(id => validId(id, g))) return false
  const spent = [...g.harvested, ...g.crafted].map(() => 0)
  for (const id of state.earned)
    for (const n of journals[id].goals) spent[n.id] += n.count
  if (spent.some((n, id) => n > total(g, id))) return false
  const a = state.active
  if (a === undefined) return true
  if (!a || !validId(a.id, g) || state.earned.includes(a.id) || !Array.isArray(a.baseline) ||
    a.baseline.length !== journals[a.id].goals.length) return false
  return journals[a.id].goals.every((n, i) => Number.isSafeInteger(a.baseline[i]) &&
    a.baseline[i] >= spent[n.id] && a.baseline[i] <= total(g, n.id))
}

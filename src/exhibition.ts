// Crop IDs refer to the garden artwork. Leaves are a design limit per bouquet,
// independent of seed prices, inventory, currency and the daily clock.
export const stems = [
  { hue: '흰색', leaves: 1 },
  { hue: '분홍', leaves: 2 },
  { hue: '노랑', leaves: 2 },
  { hue: '보라', leaves: 2 },
  { hue: '빨강', leaves: 3 },
  { hue: '파랑', leaves: 2 },
  { hue: '분홍', leaves: 1 },
  { hue: '흰색', leaves: 3 },
  { hue: '분홍', leaves: 3 },
  { hue: '보라', leaves: 3 },
  { hue: '빨강', leaves: 4 },
  { hue: '주황', leaves: 4 },
  { hue: '흰색', leaves: 4 },
  { hue: '파랑', leaves: 5 },
  { hue: '보라', leaves: 5 },
] as const

const goals = {
  alternate: '이웃한 꽃은 서로 다른 색',
  reflect: '가운데를 기준으로 좌우 색 대칭',
  pairs: '왼쪽 두 송이끼리, 오른쪽 두 송이끼리 같은 색',
  repeat: '첫 두 색을 끝 두 칸에 같은 순서로',
  rise: '양 끝에서 가운데로 한 칸씩 잎값 올리기',
  four: '꽃 네 종류 이상',
  five: '다섯 송이 모두 다른 종류',
  exact: '예산을 딱 맞게 쓰기',
}
type Goal = keyof typeof goals
type Brief = {
  title: string
  reply: string
  tray: number[]
  hue: (typeof stems)[number]['hue']
  count: number
  colors: number
  budget: number
  bonuses: [Goal, Goal]
}

// Stable IDs in customer order. Keep published briefs and leaf costs stable:
// ribbons are derived from the actual arrangement, never a saved score.
export const briefs: Brief[] = [
  {
    title: '빵집 창가',
    reply: '갓 구운 식빵 사이에 놓았더니 다들 창가에 멈춰 서네요.',
    tray: [0, 7, 6, 1, 2, 11],
    hue: '흰색',
    count: 2,
    colors: 3,
    budget: 10,
    bonuses: ['alternate', 'four'],
  },
  {
    title: '비밀 우편함',
    reply: '빨간 꽃을 따라오면 편지 넣는 곳을 금방 찾겠죠?',
    tray: [4, 10, 1, 6, 0, 7],
    hue: '빨강',
    count: 2,
    colors: 2,
    budget: 14,
    bonuses: ['reflect', 'exact'],
  },
  {
    title: '물감 언덕',
    reply: '파란 꽃 사이로 언덕 너머 하늘이 살짝 보여요.',
    tray: [5, 13, 3, 9, 1, 8],
    hue: '파랑',
    count: 2,
    colors: 3,
    budget: 15,
    bonuses: ['rise', 'five'],
  },
  {
    title: '짝꿍 소풍',
    reply: '아이들이 노란 해를 그려 넣었어요. 꽃다발에서 찾았다나요?',
    tray: [2, 11, 0, 6, 9, 3],
    hue: '노랑',
    count: 1,
    colors: 3,
    budget: 11,
    bonuses: ['pairs', 'four'],
  },
  {
    title: '나무 울타리',
    reply: '꽃 사이로 난 길을 따라 조그만 나무 대문도 달아 봤어요.',
    tray: [4, 10, 11, 2, 7, 0],
    hue: '빨강',
    count: 2,
    colors: 3,
    budget: 14,
    bonuses: ['repeat', 'exact'],
  },
  {
    title: '잔잔한 물결',
    reply: '흰 꽃 두 송이가 물 위에 부서지는 파도 같아요.',
    tray: [0, 12, 13, 5, 3, 14],
    hue: '흰색',
    count: 2,
    colors: 3,
    budget: 14,
    bonuses: ['reflect', 'five'],
  },
  {
    title: '복숭아 정원',
    reply: '벌 한 마리가 복숭아나무를 그냥 지나쳐 이리로 왔어요.',
    tray: [1, 6, 8, 4, 10, 12],
    hue: '분홍',
    count: 3,
    colors: 3,
    budget: 13,
    bonuses: ['alternate', 'exact'],
  },
  {
    title: '달빛 풍경',
    reply: '오늘은 셔터를 딱 한 번만 눌렀어요. 이 빛을 기억할게요.',
    tray: [14, 9, 13, 5, 7, 12],
    hue: '보라',
    count: 1,
    colors: 3,
    budget: 17,
    bonuses: ['rise', 'reflect'],
  },
]

export type Draft = (number | null)[]
export const emptyDraft = (): Draft => [null, null, null, null, null]
export type Exhibit = { id: number; draft: Draft; shown?: number[]; best?: number[] }

function validDraft(b: Brief, draft: Draft) {
  return (
    Array.isArray(draft) &&
    draft.length === 5 &&
    Array.from(draft).every((id) => id === null || b.tray.includes(id))
  )
}

export function judge(b: Brief, draft: Draft) {
  if (!b || !validDraft(b, draft)) throw Error('이 전시대에 놓인 꽃을 골라 주세요.')
  const flowers = draft.filter((id) => id !== null)
  const hues = flowers.map((id) => stems[id].hue)
  const costs = flowers.map((id) => stems[id].leaves)
  const cost = costs.reduce((total, n) => total + n, 0)
  const colors = new Set(hues).size
  const count = hues.filter((h) => h === b.hue).length
  const full = flowers.length === 5
  const valid = full && count === b.count && colors === b.colors && cost <= b.budget
  const meets = (goal: Goal) => {
    switch (goal) {
      case 'alternate':
        return hues.every((h, i) => h !== hues[i - 1])
      case 'reflect':
        return hues[0] === hues[4] && hues[1] === hues[3]
      case 'pairs':
        return hues[0] === hues[1] && hues[3] === hues[4]
      case 'repeat':
        return hues[0] === hues[3] && hues[1] === hues[4]
      case 'rise':
        return costs[0] < costs[1] && costs[1] < costs[2] && costs[2] > costs[3] && costs[3] > costs[4]
      case 'four':
        return new Set(flowers).size >= 4
      case 'five':
        return new Set(flowers).size === 5
      case 'exact':
        return cost === b.budget
    }
  }
  const bonuses = b.bonuses.map((key) => ({ label: goals[key], met: full && meets(key) }))
  const ribbons = valid ? 1 + bonuses.filter((goal) => goal.met).length : 0
  return { cost, colors, count, size: flowers.length, bonuses, ribbons }
}

export const record = (entry?: Exhibit) =>
  entry?.best ? judge(briefs[entry.id], entry.best).ribbons : 0

export const varieties = (entries: Exhibit[]) => new Set(entries.flatMap((e) => e.shown ?? []))

// Snapshot the first complete display in stall order, including lower-scoring
// favorites. Later changes on the live stands never replace this picture.
export function takeFairPhoto(entries: Exhibit[]) {
  if (entries.length !== briefs.length || varieties(entries).size !== stems.length) return
  const arrangements = briefs.map((_, id) => entries.find((e) => e.id === id)?.shown)
  if (arrangements.every((a) => a !== undefined)) return arrangements.map((a) => a.slice())
}

export function validExhibits(entries: unknown, photo?: unknown): entries is Exhibit[] {
  if (!Array.isArray(entries) || entries.length > briefs.length) return false
  const ids = new Set<number>()
  for (const entry of entries) {
    if (!entry || !Number.isInteger(entry.id) || ids.has(entry.id)) return false
    const b = briefs[entry.id]
    if (!b || !validDraft(b, entry.draft)) return false
    ids.add(entry.id)
    if (entry.shown === undefined && entry.best === undefined) continue
    if (!entry.shown || !entry.best || !validDraft(b, entry.shown) || !validDraft(b, entry.best))
      return false
    const shown = judge(b, entry.shown).ribbons
    if (!shown || record(entry) < shown) return false
  }
  if (photo === undefined) return true
  if (!Array.isArray(photo) || photo.length !== briefs.length) return false
  for (const [id, b] of briefs.entries()) {
    const row = photo[id]
    if (!validDraft(b, row)) return false
    const earned = judge(b, row).ribbons
    if (!earned || record(entries.find((e) => e.id === id)) < earned) return false
  }
  return new Set(photo.flat()).size === stems.length
}

export type DesignAction =
  { type: 'arrange'; id: number; draft: Draft } | { type: 'exhibit'; id: number }

export function design(entries: Exhibit[], action: DesignAction): Exhibit[] {
  const { id } = action
  const b = briefs[id]
  if (!Number.isInteger(id) || !b) throw Error('전시 주제를 다시 골라 주세요.')
  const previous = entries.find((entry) => entry.id === id)
  const draft = action.type === 'arrange' ? action.draft : (previous?.draft ?? emptyDraft())
  const { ribbons } = judge(b, draft)
  const next: Exhibit = { ...previous, id, draft: [...draft] }
  if (action.type === 'exhibit') {
    if (!ribbons) throw Error('송이 수와 색, 예산을 확인해 주세요.')
    next.shown = draft.filter((crop) => crop !== null)
    if (ribbons > record(previous)) next.best = next.shown.slice()
  }
  return previous ? entries.map((entry) => (entry === previous ? next : entry)) : [...entries, next]
}

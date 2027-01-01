import { neighbors } from './letters.ts'
import { invited, pairs, photos } from './commissions.ts'
import { design, takeFairPhoto, validExhibits, type DesignAction, type Exhibit } from './exhibition.ts'
import { study, validResearch, type Cross, type Research } from './research.ts'
import { doExchange, exchangeSpent, ownsWindmill, windmillName, type ExchangeAction, type ExchangeRecord } from './exchange.ts'
import { doJournal, validJournal, type JournalAction, type JournalState } from './journal.ts'

export type Need = { id: number; count: number }
type Card = { id: number; step: number }
type Decoration = number | 'windmill'
export type Order = {
  customer: string
  title: string
  line: string
  needs: Need[]
  coins: number
  gems: number
  avatar: number
}
export type Game = {
  coins: number
  gems: number
  stage: number
  shop: number
  greenhouse: number
  selected: number
  plots: ({ crop: number; ready: number } | null)[]
  stock: number[]
  harvested: number[]
  crafted: number[]
  orders: number
  // Absent on earlier v1 saves and until the first post-festival delivery.
  letters?: number[]
  keepsake?: Decoration
  framed?: Card
  potted?: number
  photos?: number[]
  exhibits?: Exhibit[]
  fairPhoto?: number[][]
  research?: Research
  journal?: JournalState
  exchanges?: ExchangeRecord[]
  extras: number
  claimed: number[]
  dailyDay: number
  dailyCount: number
  dailyTotal: number
  // Region at the first delivery. Older v1 saves keep their original second order.
  dailyStage?: number
  wins: number
  event: { end: number; start: number; target: number; crop: number; count: number } | null
}

type UpgradeType = 'shop' | 'greenhouse' | 'land' | 'stage'
export type Action =
  | DesignAction
  | JournalAction
  | ExchangeAction
  | { type: 'study' | 'cross'; cross: Cross }
  | { type: 'photo'; id: number }
  | { type: 'post'; id: number; step: number }
  | { type: 'display'; id: Decoration | null }
  | { type: 'pot'; id: number | null }
  | { type: 'frame'; card: Card | null }
  | { type: 'plot' | 'select' | 'craft' | 'sell' | 'claim'; id: number }
  | { type: 'daily'; day: number; step: number }
  | { type: 'deliver' | 'extra' | 'start' | 'finish' | UpgradeType }

export const stages = [
  { name: '햇살 마을', description: '빈 꽃집에 불을 켜고 이웃들과 첫인사를 나눠요.' },
  { name: '바람 언덕', description: '풍차 옆 오솔길에 라벤더와 장미가 피어요.' },
  { name: '물빛 나루', description: '강가의 수국과 백합으로 뱃길을 장식해요.' },
  { name: '노을 정원', description: '작약과 아이리스로 저녁 음악회를 준비해요.' },
  { name: '별빛 산장', description: '동백 숲을 지나 희귀한 은방울꽃을 찾아요.' },
  { name: '달맞이 섬', description: '푸른 장미와 달빛 연꽃을 키워 꽃 축제를 열어요.' },
]

function flower(
  name: string,
  stage: number,
  cost: number,
  seconds: number,
  price: number,
  rare = false,
) {
  return { name, stage, cost, seconds, price, rare }
}

export const crops = [
  flower('데이지', 0, 0, 3, 5),
  flower('튤립', 0, 2, 5, 8),
  flower('해바라기', 0, 3, 7, 11),
  flower('라벤더', 1, 4, 10, 13),
  flower('장미', 1, 6, 12, 17),
  flower('수국', 2, 7, 15, 20),
  flower('코스모스', 2, 5, 9, 15),
  flower('백합', 2, 9, 18, 24),
  flower('작약', 3, 12, 24, 31),
  flower('아이리스', 3, 15, 28, 36),
  flower('동백', 4, 18, 32, 42),
  flower('달리아', 4, 20, 38, 47),
  flower('은방울꽃', 4, 24, 48, 57, true),
  flower('푸른 장미', 5, 32, 65, 73, true),
  flower('달빛 연꽃', 5, 45, 90, 99, true),
]
const need = (id: number, count = 1): Need => ({ id, count })

export const bouquets = [
  { name: '봄 인사', stage: 0, needs: [need(0, 2), need(1)] },
  { name: '햇살 한 줌', stage: 0, needs: [need(2, 2), need(0)] },
  { name: '바람 편지', stage: 1, needs: [need(3, 2), need(4), need(1)] },
  { name: '물결 리본', stage: 2, needs: [need(5), need(6, 2), need(7)] },
  { name: '저녁 왈츠', stage: 3, needs: [need(8, 2), need(9), need(4), need(3)] },
  { name: '별의 노래', stage: 4, needs: [need(10, 2), need(11), need(12), need(7)] },
  { name: '쪽빛 꿈', stage: 5, needs: [need(13, 2), need(12), need(9), need(5)] },
  { name: '달의 화관', stage: 5, needs: [need(14, 2), need(13), need(11), need(8), need(0)] },
]
const items = [...crops, ...bouquets]
export const itemName = (id: number) => items[id].name
export const growSeconds = (g: Game, id: number) =>
  Math.ceil((crops[id].seconds * (100 - 15 * g.greenhouse)) / 100)

function basePrice(id: number): number {
  if (id < crops.length) return crops[id].price
  const ingredients = bouquets[id - crops.length].needs
  return Math.ceil(1.25 * ingredients.reduce((s, n) => s + crops[n.id].price * n.count, 0))
}
export const sellPrice = (g: Game, id: number) => Math.round(basePrice(id) * (1 + g.shop / 10))
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export function newGame(): Game {
  return {
    coins: 60,
    gems: 0,
    selected: 0,
    shop: 0,
    greenhouse: 0,
    stage: 0,
    plots: [
      { crop: 0, ready: 1 },
      { crop: 1, ready: 1 },
      { crop: 2, ready: 1 },
      null,
      { crop: 0, ready: 0 },
      null,
    ],
    stock: items.map(() => 0),
    harvested: crops.map(() => 0),
    crafted: bouquets.map(() => 0),
    orders: 0,
    extras: 0,
    claimed: [],
    dailyDay: -1,
    dailyCount: 0,
    dailyTotal: 0,
    wins: 0,
    event: null,
  }
}

export const customers = [
  '빵집 유나',
  '우체부 준',
  '화가 모아',
  '선생님 다온',
  '목수 태오',
  '선장 소라',
  '정원사 봄',
  '사진가 하늘',
]
const request = (avatar: number, title: string, line: string, ...needs: Need[]) => ({
  avatar,
  customer: customers[avatar],
  title,
  line,
  needs,
})

const chapters = [
  request(0, '첫 손님', '갓 구운 빵 옆에 놓을 꽃 한 송이 부탁해요.', need(0)),
  request(1, '노란 우편함', '첫 편지와 함께 배달할 꽃을 찾고 있어요.', need(1), need(2)),
  request(6, '창가의 새 식구', '창문마다 작은 꽃병을 하나씩 둘 거예요.', need(0, 3)),
  request(3, '작은 입학식', '새로 온 아이가 수줍게 웃었어요. 꽃다발로 맞아 줄래요?', need(15)),
  request(7, '빛을 향해', '아침 햇살이 좋을 때 꽃을 찍으러 왔어요.', need(1, 2), need(2, 2)),
  request(
    4,
    '언덕의 이정표',
    '풍차로 가는 길에 새 표지판을 세웠어요. 꽃을 걸어 볼까요?',
    need(16),
    need(1),
  ),

  request(2, '보랏빛 물감', '라벤더의 짙은 보라색을 화폭에 담고 싶어요.', need(3, 3)),
  request(0, '장미 설탕', '장미 모양 쿠키를 진짜 장미와 나란히 놓을 거예요.', need(4, 3), need(0, 2)),
  request(1, '향기 나는 답장', '올봄에 받은 편지에 이제야 답장을 써요.', need(17)),
  request(4, '풍차 수리', '풍차가 다시 돌아가요. 문 앞에 꽃도 달아 주세요.', need(16), need(3, 3)),
  request(7, '두 사람의 초상', '일 년 전 이곳에서 만난 두 분이 결혼하신대요.', need(15), need(4, 4)),
  request(5, '강으로 가는 길', '배가 곧 떠나요. 언덕의 향기를 강 너머로 전할게요.', need(17, 2)),

  request(5, '잔물결', '뱃머리에 수국을 달면 멀리서도 우리 배인 줄 알겠죠?', need(5, 4)),
  request(6, '강둑 산책', '따라 걸을 수 있는 분홍 꽃길을 만들어요.', need(6, 5), need(3, 2)),
  request(3, '그림 일기', '아이들이 수국과 백합을 자세히 관찰하고 싶대요.', need(7, 3), need(5, 3)),
  request(
    2,
    '습작 전시회',
    '강가에서 그린 그림을 처음 선보여요. 꽃다발도 부탁해요.',
    need(18),
    need(4, 2),
  ),
  request(
    1,
    '건너편 등대',
    '등대를 지키는 친구에게 생일 선물을 보내요.',
    need(16),
    need(17),
    need(7, 2),
  ),
  request(
    7,
    '저녁 배',
    '노을 속에서 마지막 배를 기다리는 사람들을 찍고 있어요.',
    need(18, 2),
    need(2, 2),
  ),

  request(
    4,
    '정원 의자',
    '공연을 볼 수 있게 벤치를 만들었어요. 작약을 곁들여 볼까요?',
    need(8, 4),
    need(0, 3),
  ),
  request(2, '보라색 무대', '노을 아래서도 또렷이 보일 보라색 꽃을 골랐어요.', need(9, 5), need(3, 3)),
  request(0, '과자와 차', '공연을 기다리는 손님들께 차를 대접하려고요.', need(19), need(1, 4)),
  request(6, '작약의 계절', '은은한 꽃향기가 객석까지 닿으면 좋겠어요.', need(8, 6), need(18)),
  request(3, '합창단의 밤', '무대에 오를 아이들에게 용기를 주세요.', need(17), need(19), need(9, 3)),
  request(7, '별이 뜰 때', '마지막 곡이 끝나면 다 함께 별을 보러 가요.', need(19, 2), need(16)),

  request(
    6,
    '숲속의 붉은 점',
    '눈 내린 숲에 동백이 피었네요. 산장에도 가져다줘요.',
    need(10, 5),
    need(7, 2),
  ),
  request(4, '새 나무 액자', '산장 벽에 걸 액자를 달리아로 장식할 거예요.', need(11, 6), need(8, 2)),
  request(1, '은빛 종소리', '은방울꽃이 피면 꼭 편지를 보내기로 했어요.', need(12, 4), need(17)),
  request(5, '산장의 손님', '산에서 보는 별은 바다에서 보는 것과 또 다르네요.', need(20), need(11, 4)),
  request(3, '밤하늘 교실', '아이들과 별자리 이름을 붙인 꽃다발을 만들어요.', need(20, 2), need(12, 2)),
  request(
    2,
    '초대장의 그림',
    '섬에서 꽃 축제가 열린대요. 제가 초대장을 그릴게요.',
    need(19),
    need(20),
    need(10, 4),
  ),

  request(5, '달맞이 부두', '먼저 도착한 손님들께 바다색 꽃을 건넬게요.', need(13, 6), need(5, 4)),
  request(7, '달빛을 담아', '연꽃이 물 위에 뜬 순간을 기다려 왔어요.', need(14, 4), need(12, 4)),
  request(0, '축제 만찬', '파란 리본으로 묶어서 긴 식탁 양쪽에 둘래요.', need(21, 2), need(4, 4)),
  request(4, '달 모양 아치', '정원 입구에 커다란 초승달을 만들었어요.', need(22), need(20), need(13, 3)),
  request(
    1,
    '마지막 배달',
    '마을마다 인사를 돌렸어요. 이제 다들 이곳에 모일 거예요.',
    need(21),
    need(22),
    need(14, 4),
  ),
  request(
    6,
    '우리들의 꽃 축제',
    '첫 데이지를 기억해요? 오늘은 우리 모두의 정원을 축하해요.',
    need(15),
    need(21, 2),
    need(22, 2),
  ),
]

export const saleValue = (g: Game, needs: Need[]) =>
  needs.reduce((s, n) => s + sellPrice(g, n.id) * n.count, 0)

function quote(g: Game, req: ReturnType<typeof request>, bonus: number, gems: number): Order {
  const total = saleValue(g, req.needs)
  return {
    ...req,
    needs: req.needs.map((n) => ({ ...n })),
    coins: Math.ceil(total * 1.25) + bonus,
    gems,
  }
}

export function story(g: Game): Order | null {
  if (g.orders >= 6 * (g.stage + 1)) return null
  return quote(g, chapters[g.orders], 18 + 10 * g.stage, (g.orders + 1) % 6 ? 0 : 4)
}

export const received = (g: Game, id: number) => g.letters?.[id] ?? 0
export const ownsGift = (g: Game, id: number) =>
  integer(id, neighbors.length - 1) && received(g, id) === neighbors[id].letters.length
const ownsDecoration = (g: Game, id: Decoration) =>
  id === 'windmill' ? ownsWindmill(g) : ownsGift(g, id)
export const decorationName = (id: Decoration) =>
  id === 'windmill' ? windmillName : neighbors[id].gift

// Older v1 builds accept only owned numeric gifts in keepsake. They preserve
// unknown fields when saving, so leave the slot empty for them.
type SavedGame = Game & { windmillDisplayed?: true }
export function gameForSave(g: Game): SavedGame {
  if (g.keepsake !== 'windmill') return g
  const { keepsake, ...rest } = g
  return { ...rest, windmillDisplayed: true }
}

// Called after validation. A gift chosen on an older build (including id 0)
// supersedes the marker. Consume it so storing that gift won't revive the mill.
export function gameForPlay(g: SavedGame): Game {
  if (!g.windmillDisplayed) return g
  const { windmillDisplayed, ...rest } = g
  return { ...rest, keepsake: g.keepsake ?? 'windmill' }
}

export const discovered = (g: Game, id: number) =>
  !!g.research?.album.some((x) => x.id === id)
const ownsCard = (g: Game, card: Card) =>
  !!card && integer(card.id, neighbors.length - 1) && integer(card.step, received(g, card.id) - 1)

export function neighborOrder(g: Game, id: number): Order | null {
  if (g.orders !== chapters.length || !integer(id, neighbors.length - 1)) return null
  const step = received(g, id)
  const letter = neighbors[id].letters[step]
  if (!letter) return null
  return quote(g, request(id, letter.title, letter.line, ...letter.needs), 40 + 20 * step, step + 1)
}

export const pairName = (index: number) => {
  const { left, right } = pairs[index]
  return [left, right].map((id) => customers[id].split(' ')[1]).join(' × ')
}

export function commission(g: Game, id: number): Order | null {
  const taken = g.photos ?? []
  if (g.orders !== chapters.length || !integer(id, photos.length - 1) || taken.includes(id)) return null
  const shot = photos[id]
  if (!invited(taken, shot.pair)) return null
  const { left, line } = pairs[shot.pair]
  const req = request(left, shot.name, line, ...shot.needs)
  req.customer = pairName(shot.pair)
  return quote(g, req, 60, shot.after === undefined ? 1 : 2)
}

export const dailyProgress = (g: Game, day: number) => (g.dailyDay === day ? g.dailyCount : 0)

const dailyVisits = [
  [
    ['아침 시장', '시장 가판대를 꽃으로 채워 주세요.'],
    ['오후 소풍', '친구와 강가로 꽃놀이를 가요.'],
    ['저녁 모임', '식탁 가운데에 둘 꽃다발이 필요해요.'],
  ],
  [
    ['창가의 아침', '창가에 빈 우유병을 나란히 놓았어요. 한 송이씩 꽂아 볼래요.'],
    ['꽃잎 책갈피', '친구와 꽃을 눌러 말려서 책갈피를 만들 거예요.'],
    ['마지막 곡', '첫 연주를 마친 동생에게 꽃다발을 안겨 주고 싶어요.'],
  ],
  [
    ['골목 꽃길', '골목 어귀에 작은 꽃 수레를 세워 둘 거예요.'],
    ['그림 편지', '멀리 사는 친구에게 여기 핀 꽃을 그려 보내려고요.'],
    ['밤 기차', '오랜만에 돌아오는 친구를 꽃다발 들고 마중 나가요.'],
  ],
]

function dailyNeeds(g: Game, day: number, step: number, stage: number) {
  if (step === 2) {
    const recipes = bouquets.filter((b) => b.stage <= stage).length
    return [need(crops.length + (day % recipes))]
  }
  const size = crops.filter((c) => c.stage <= stage).length
  const stem = (offset: number, count: number) => need((day + offset) % size, count)
  if (!step) return [stem(0, 2 + stage), stem(1, 1)]
  if (g.dailyStage === undefined) return [stem(1, 2 + stage), stem(2, 2)]

  // Skip the first two flowers. Rotate the interval after each full pass
  // through the unlocked pool so every variety gets the same demand.
  const cycle = Math.floor(day / size)
  if (size === 3) return [stem(2, 2), stem(cycle % 2, 2)]
  return [stem(2 + (cycle % (size - 3)), 2 + stage), stem(size - 1, 2)]
}

export function daily(g: Game, day: number): Order | null {
  const i = dailyProgress(g, day)
  if (day < g.dailyDay || i >= 3) return null
  const stage = i === 1 ? (g.dailyStage ?? g.stage) : g.stage
  const [title, line] = dailyVisits[day % dailyVisits.length][i]
  const req = request((day + i * 3) % customers.length, title, line, ...dailyNeeds(g, day, i, stage))
  return quote(g, req, 30 + stage * 12, i + 1)
}

export function extra(g: Game): Order {
  const i = g.extras
  const total = crops.filter((c) => c.stage <= g.stage).length
  const recipes = bouquets.filter((b) => b.stage <= g.stage).length
  const req = request(
    (i * 3 + 2) % 8,
    ['창가 장식', '작은 선물', '기념일'][i % 3],
    [
      '창가에 두고 매일 볼 꽃을 골랐어요.',
      '오랜만에 만나는 친구에게 꽃을 주고 싶어요.',
      '기다리던 날이에요. 예쁘게 묶어 주세요.',
    ][i % 3],
    ...(i % 3 === 2
      ? [need(crops.length + (Math.floor(i / 3) % recipes))]
      : [need(i % total, 2 + g.stage), need((i + 1) % total, 1 + (i % 2))]),
  )
  return quote(g, req, 10 + g.stage * 5, (i + 1) % 5 === 0 ? 1 : 0)
}

const facilities = {
  shop: { cost: [90, 350, 780], min: [0, 2, 4] },
  greenhouse: { cost: [150, 460, 920], min: [1, 3, 4] },
  land: { cost: [160, 470], min: [1, 3] },
}
const gates = [
  { cost: 150, shop: 1, land: 0, greenhouse: 0 },
  { cost: 300, shop: 1, land: 1, greenhouse: 1 },
  { cost: 600, shop: 2, land: 1, greenhouse: 1 },
  { cost: 900, shop: 2, land: 2, greenhouse: 2 },
  { cost: 1450, shop: 3, land: 2, greenhouse: 3 },
]
function level(g: Game, type: 'land' | 'shop' | 'greenhouse') {
  return type === 'land' ? (g.plots.length - 6) / 3 : g[type]
}
const labels = { shop: '꽃집', greenhouse: '온실', land: '텃밭' }
const facilityTypes = ['shop', 'land', 'greenhouse'] as const
type Upgrade = {
  type: UpgradeType
  name: string
  description: string
  cost: number
  locked: string
  max: boolean
}

export function upgrades(g: Game): Upgrade[] {
  const options: Upgrade[] = facilityTypes.map((type) => {
    const current = level(g, type)
    const info = facilities[type]
    const max = current >= info.cost.length
    const next = max ? current : current + 1
    const description = {
      shop: '꽃 판매와 주문 대금 +' + next * 10 + '%',
      land: '텃밭 ' + (6 + next * 3) + '칸',
      greenhouse: '새로 물 준 꽃의 성장 시간 −' + next * 15 + '%',
    }[type]
    return {
      type,
      name: labels[type] + ' ' + next + '단계',
      description,
      cost: info.cost[current] ?? 0,
      max,
      locked: g.stage < info.min[current] ? stages[info.min[current]].name + '에서 열려요' : '',
    }
  })
  const gate = gates[g.stage]
  const nextArea = stages[g.stage + 1]
  const required: string[] = []
  if (gate) {
    if (g.orders < (g.stage + 1) * 6) required.push('이야기 주문 ' + (g.orders % 6) + '/6')
    for (const type of facilityTypes) {
      if (level(g, type) < gate[type]) required.push(labels[type] + ' ' + gate[type] + '단계')
    }
  }
  options.push({
    type: 'stage',
    name: nextArea?.name ?? '모든 지역 개방',
    description: nextArea?.description ?? '섬까지 꽃길이 이어졌어요.',
    cost: gate?.cost ?? 0,
    locked: required.join(' · '),
    max: !gate,
  })
  return options
}

function challenge(g: Game) {
  const crop = [0, 1, 2, 0, 2, 1][g.wins % 6]
  const tier = Math.min(4, Math.floor(g.wins / 3))
  return { crop, target: 5 + tier * 2, duration: 50 - tier * 4, coins: 40 + 16 * tier, gems: 1 + tier }
}

export function eventInfo(g: Game, now: number) {
  const { crop, target, duration, coins, gems } = challenge(g)
  const e = g.event
  const status = !e ? 'idle' : e.count >= target ? 'won' : e.end <= now ? 'failed' : 'active'
  const seconds = !e || status === 'failed' ? duration : Math.max(0, Math.ceil((e.end - now) / 1000))
  return { status, seconds, count: e?.count ?? 0, crop, target, coins, gems } as const
}

export function missions(g: Game) {
  const list: {
    id: number
    name: string
    count: number
    target: number
    coins: number
    gems: number
  }[] = []
  function add(name: string, count: number, target: number, coins: number, gems: number) {
    list.push({ id: list.length, name, count, target, coins, gems })
  }
  // Append only. Saved receipt IDs index this list.
  for (const n of [1, 10, 50, 100, 300, 600, 1200]) {
    add('꽃 ' + n + '송이 수확', sum(g.harvested), n, 10 + Math.ceil(n / 2), n < 100 ? 1 : 5)
  }
  for (const n of [1, 5, 15, 30, 60, 120]) {
    add('꽃다발 ' + n + '개 제작', sum(g.crafted), n, 10 + n * 3, n < 30 ? 2 : 5)
  }
  for (const n of [6, 12, 18, 24, 30, 36]) {
    add('이야기 주문 ' + n + '건 완료', g.orders, n, 5 * n, 3)
  }
  for (const n of [5, 10, 15]) {
    add('꽃 ' + n + '종 수집', g.harvested.filter(Boolean).length, n, 12 * n, 4)
  }
  add('꽃다발 8종 완성', g.crafted.filter(Boolean).length, 8, 300, 8)
  for (const n of [1, 5, 15, 30]) add('수확 도전 ' + n + '회 성공', g.wins, n, 15 * n, 3)
  for (const n of [1, 3, 9, 21]) add('오늘의 주문 누적 ' + n + '건', g.dailyTotal, n, 10 * n, 3)
  for (const n of [5, 20, 50]) add('단골 주문 ' + n + '건 완료', g.extras, n, 6 * n, 5)
  crops.forEach((c, id) =>
    add(c.name + ' 30송이 수확', g.harvested[id], 30, 5 * c.price, c.rare ? 6 : 3),
  )
  add('모든 꽃 100송이씩 수확', Math.min(...g.harvested), 100, 2500, 30)
  return list
}

function integer(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max
}

function requireItem(g: Game, id: number, pool = items) {
  if (!integer(id, pool.length - 1)) throw Error('품목을 확인해 주세요.')
  if (pool[id].stage > g.stage) throw Error(stages[pool[id].stage].name + '에서 열려요.')
}

function tend(g: Game, id: number, now: number) {
  if (!integer(id, g.plots.length - 1)) throw Error('열린 밭을 골라 주세요.')
  const plot = g.plots[id]
  if (!plot) {
    const seed = crops[g.selected]
    if (g.coins < seed.cost) throw Error('코인이 부족해요. 데이지는 무료로 심을 수 있어요.')
    g.coins -= seed.cost
    g.plots[id] = { crop: g.selected, ready: 0 }
    return seed.name + ' 심기 완료 · 물을 주세요.'
  }
  const { crop, ready } = plot
  const name = crops[crop].name
  const duration = growSeconds(g, crop) * 1000
  if (!ready) {
    plot.ready = now + duration
    return '물을 줬어요. 한 번 더 누르면 빨리 자라요.'
  }
  if (ready > 1 && ready > now) {
    plot.ready = Math.max(1, now, ready - duration / 4)
    return plot.ready <= now || plot.ready === 1 ? '꽃이 피었어요. 수확해 보세요!' : '쑥쑥 자라요!'
  }
  g.stock[crop]++
  g.harvested[crop]++
  g.plots[id] = null
  const e = g.event
  if (e && e.crop === crop && now >= e.start && now < e.end && e.count < e.target) {
    e.count++
    if (e.count === e.target) return '수확 도전 성공! 보상을 받아 보세요.'
  }
  return name + ' +1'
}

function consume(g: Game, needs: Need[]) {
  const missing = needs.find((n) => g.stock[n.id] < n.count)
  if (missing) throw Error(itemName(missing.id) + ' 부족 · ' + g.stock[missing.id] + '/' + missing.count)
  for (const n of needs) g.stock[n.id] -= n.count
}

function reward(g: Game, prize: { coins: number; gems: number }) {
  g.coins += prize.coins
  g.gems += prize.gems
  return '코인 +' + prize.coins + (prize.gems ? ' · 보석 +' + prize.gems : '')
}

export function act(g: Game, a: Action, now: number, day: number): string {
  if (!integer(now) || !integer(day)) throw Error('시간을 확인해 주세요.')
  switch (a.type) {
    case 'exchange':
      return doExchange(g, a)
    case 'journalStart':
    case 'journalClaim':
    case 'journalCancel':
      return doJournal(g, a)
    case 'study':
    case 'cross': {
      if (g.stage < 1) throw Error('바람 언덕에서 연구 화단이 열려요.')
      const prior = g.research?.album.length ?? 0
      g.research = study(g.research, a.cross, a.type === 'cross')
      if (a.type === 'study') return '꽃무늬를 바꿨어요.'
      return g.research.album.length > prior ? '새 품종을 발견했어요!' : '이미 기록한 품종이에요.'
    }
    case 'arrange':
    case 'exhibit':
      if (g.orders !== chapters.length) throw Error('꽃 축제를 마치면 전시할 수 있어요.')
      g.exhibits = design(g.exhibits ?? [], a)
      if (a.type === 'exhibit' && !g.fairPhoto) {
        const photo = takeFairPhoto(g.exhibits)
        if (photo) g.fairPhoto = photo
      }
      return a.type === 'arrange' ? '꽃을 배치했어요.' : '꽃다발을 전시했어요.'
    case 'select':
      requireItem(g, a.id, crops)
      g.selected = a.id
      return itemName(a.id) + ' 선택 · 빈 밭에 심어 보세요.'
    case 'plot':
      return tend(g, a.id, now)
    case 'craft': {
      requireItem(g, a.id)
      const index = a.id - crops.length
      if (index < 0) throw Error('만들 꽃다발을 골라 주세요.')
      consume(g, bouquets[index].needs)
      g.crafted[index]++
      g.stock[a.id]++
      return itemName(a.id) + ' 완성!'
    }
    case 'sell': {
      requireItem(g, a.id)
      consume(g, [need(a.id)])
      return '판매 완료 · ' + reward(g, { coins: sellPrice(g, a.id), gems: 0 })
    }
    case 'claim': {
      const mission = missions(g)[a.id]
      if (!integer(a.id) || !mission) throw Error('미션을 확인해 주세요.')
      if (g.claimed.includes(a.id)) throw Error('이미 받은 보상이에요.')
      if (mission.count < mission.target) throw Error('목표를 달성한 뒤 받을 수 있어요.')
      g.claimed.push(a.id)
      return reward(g, mission)
    }
    case 'photo': {
      const order = commission(g, a.id)
      if (!order) throw Error('사진첩에서 다른 의뢰를 골라 주세요.')
      consume(g, order.needs)
      g.photos ??= []
      g.photos.push(a.id)
      return '기념사진 도착 · ' + reward(g, order)
    }
    case 'post': {
      // Match the displayed step too. A stale tap must never fill the next order.
      const order = neighborOrder(g, a.id)
      if (!order || a.step !== received(g, a.id)) throw Error('이웃의 주문을 다시 확인해 주세요.')
      consume(g, order.needs)
      g.letters ??= neighbors.map(() => 0)
      g.letters[a.id]++
      return '감사 엽서 도착 · ' + reward(g, order)
    }
    case 'pot':
      if (a.id === null) {
        delete g.potted
        return '화분을 보관했어요.'
      }
      if (!discovered(g, a.id)) throw Error('연구 화단에서 발견한 꽃을 골라 주세요.')
      g.potted = a.id
      return '정원에 화분을 놓았어요.'
    case 'frame':
      if (a.card === null) {
        delete g.framed
        return '엽서를 보관했어요.'
      }
      if (!ownsCard(g, a.card)) throw Error('이웃에게 받은 엽서를 골라 주세요.')
      g.framed = { id: a.card.id, step: a.card.step }
      return '정원에 엽서를 걸었어요.'
    case 'display':
      if (a.id === null) {
        delete g.keepsake
        return '정원 장식을 보관했어요.'
      }
      if (!ownsDecoration(g, a.id))
        throw Error(a.id === 'windmill' ? '마을 장터 배지 여섯 개를 모아 주세요.' : '이웃의 주문을 모두 마치면 받을 수 있어요.')
      g.keepsake = a.id
      return '정원에 놓았어요 · ' + decorationName(a.id)
    case 'deliver':
    case 'daily':
    case 'extra': {
      const order = a.type === 'deliver' ? story(g) : a.type === 'daily' ? daily(g, day) : extra(g)
      if (!order) {
        if (a.type === 'daily') throw Error('오늘의 주문은 모두 마쳤어요.')
        throw Error(
          g.orders === chapters.length ? '모든 이야기 주문을 마쳤어요.' : '다음 지역을 열어 주세요.',
        )
      }
      if (a.type === 'daily' && (a.day !== day || a.step !== dailyProgress(g, day)))
        throw Error('오늘의 주문을 다시 확인해 주세요.')
      consume(g, order.needs)
      if (a.type === 'deliver') g.orders++
      else if (a.type === 'extra') g.extras++
      else {
        g.dailyCount = dailyProgress(g, day) + 1
        g.dailyDay = day
        g.dailyTotal++
        if (g.dailyCount === 1) g.dailyStage = g.stage
        else delete g.dailyStage
      }
      return '납품 완료 · ' + reward(g, order)
    }
    case 'shop':
    case 'land':
    case 'greenhouse':
    case 'stage': {
      const option = upgrades(g).find((u) => u.type === a.type)!
      if (option.max) throw Error('더 확장할 곳이 없어요.')
      if (option.locked) throw Error(option.locked)
      if (g.coins < option.cost) throw Error('코인 ' + (option.cost - g.coins) + '개가 더 필요해요.')
      g.coins -= option.cost
      if (a.type === 'land') g.plots.push(null, null, null)
      else g[a.type]++
      return option.name + (a.type === 'stage' ? ' 개방!' : ' 완성!')
    }
    case 'start': {
      const info = eventInfo(g, now)
      if (info.status === 'won') throw Error('이전 도전 보상을 먼저 받아 주세요.')
      if (info.status === 'active') throw Error('이미 도전 중이에요.')
      g.event = {
        crop: info.crop,
        target: info.target,
        count: 0,
        start: now,
        end: now + info.seconds * 1000,
      }
      return itemName(info.crop) + ' ' + info.target + '송이를 수확해 보세요!'
    }
    case 'finish': {
      const info = eventInfo(g, now)
      if (info.status !== 'won') throw Error('도전에 성공하면 보상을 받을 수 있어요.')
      g.wins++
      g.event = null
      return reward(g, info)
    }
    default:
      throw Error('할 수 없는 작업이에요.')
  }
}

// Validate the saved state before rendering or accepting any action.
// Count all ingredients already spent in story orders and bouquets. Sales
// and changing daily orders are not logged, so this is a lower bound.
export function validGame(value: unknown): value is Game {
  if (!value || typeof value !== 'object') return false
  const g = value as SavedGame
  if (
    !integer(g.coins) ||
    !integer(g.gems) ||
    !integer(g.wins) ||
    !integer(g.extras) ||
    !integer(g.stage, stages.length - 1) ||
    !integer(g.orders, 6 * (g.stage + 1)) ||
    g.orders < 6 * g.stage ||
    !integer(g.shop, 3) ||
    !integer(g.greenhouse, 3) ||
    !integer(g.selected, crops.length - 1) ||
    crops[g.selected].stage > g.stage
  )
    return false
  if (
    !integer(g.dailyTotal) ||
    !integer(g.dailyCount, 3) ||
    g.dailyCount > g.dailyTotal ||
    (g.dailyStage !== undefined && !integer(g.dailyStage, g.stage)) ||
    (g.dailyCount === 0 ? g.dailyDay !== -1 || g.dailyTotal !== 0 : !integer(g.dailyDay))
  )
    return false
  if (!Array.isArray(g.plots) || ![6, 9, 12].includes(g.plots.length)) return false
  for (const plot of g.plots) {
    if (
      plot !== null &&
      (!plot ||
        !integer(plot.crop, crops.length - 1) ||
        crops[plot.crop].stage > g.stage ||
        !integer(plot.ready))
    )
      return false
  }
  for (const type of facilityTypes) {
    const current = level(g, type)
    if (current && g.stage < facilities[type].min[current - 1]) return false
    if (g.stage && current < gates[g.stage - 1][type]) return false
  }

  const counts = (xs: number[], size: number) =>
    Array.isArray(xs) && xs.length === size && Array.from(xs).every((n) => integer(n))
  if (
    !counts(g.stock, items.length) ||
    !counts(g.harvested, crops.length) ||
    !counts(g.crafted, bouquets.length)
  )
    return false
  if (!validJournal(g)) return false
  const produced = [...g.harvested, ...g.crafted]
  const spent = [...g.stock]
  const exchanged = exchangeSpent(g)
  if (!exchanged) return false
  for (const n of exchanged) spent[n.id] += n.count
  for (let i = 0; i < g.orders; i++) {
    for (const n of chapters[i].needs) spent[n.id] += n.count
  }
  if (g.letters !== undefined) {
    if (g.orders !== chapters.length || !counts(g.letters, neighbors.length)) return false
    for (const [id, count] of g.letters.entries()) {
      const route = neighbors[id].letters
      if (count > route.length) return false
      for (let step = 0; step < count; step++) {
        for (const n of route[step].needs) spent[n.id] += n.count
      }
    }
  }
  if (g.keepsake !== undefined && !ownsDecoration(g, g.keepsake)) return false
  if (g.windmillDisplayed !== undefined && (g.windmillDisplayed !== true || !ownsWindmill(g))) return false
  if (g.framed !== undefined && !ownsCard(g, g.framed)) return false
  if (g.research !== undefined && (g.stage < 1 || !validResearch(g.research))) return false
  if (g.potted !== undefined && !discovered(g, g.potted)) return false
  if (
    (g.exhibits !== undefined || g.fairPhoto !== undefined) &&
    (g.orders !== chapters.length || !validExhibits(g.exhibits, g.fairPhoto))
  )
    return false
  if (g.photos !== undefined) {
    if (g.orders !== chapters.length || !Array.isArray(g.photos) || g.photos.length > photos.length)
      return false
    const seen: number[] = []
    for (const id of g.photos) {
      if (!integer(id, photos.length - 1) || seen.includes(id) || !invited(seen, photos[id].pair))
        return false
      for (const n of photos[id].needs) spent[n.id] += n.count
      seen.push(id)
    }
  }
  bouquets.forEach((b, i) => {
    for (const n of b.needs) spent[n.id] += g.crafted[i] * n.count
  })
  if (produced.some((n, i) => n < spent[i] || (n > 0 && items[i].stage > g.stage))) return false

  const e = g.event
  if (e !== null) {
    const goal = challenge(g)
    if (
      !e ||
      !integer(e.start) ||
      !integer(e.end) ||
      e.end - e.start !== goal.duration * 1000 ||
      e.crop !== goal.crop ||
      e.target !== goal.target ||
      !integer(e.count, goal.target) ||
      e.count > g.harvested[e.crop]
    )
      return false
  }
  const all = missions(g)
  return (
    Array.isArray(g.claimed) &&
    g.claimed.length <= all.length &&
    new Set(g.claimed).size === g.claimed.length &&
    Array.from(g.claimed).every((id) => integer(id, all.length - 1) && all[id].count >= all[id].target)
  )
}

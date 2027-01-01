import { exchangeLink, exchangePage } from './exchangeView.ts'
import { btn } from './button.ts'
import { labLink, labPage } from './lab.ts'
import { onShelf, shelfEntry, shelfPage } from './shelf.ts'
import { beds, nextStep, ingredients, harvestSchedule } from './planner.ts'
import { journals, journalEarned, journalProgress, journalRegion, journalReward } from './journal.ts'
import { briefs, record, varieties } from './exhibition.ts'
import { exhibitionLink, exhibitionPage, shownCount } from './showcase.ts'
import { sound } from './sound.ts'
import {
  crops,
  bouquets,
  itemName,
  stages,
  missions,
  upgrades,
  story,
  customers,
  commission,
  pairName,
  neighborOrder,
  received,
  ownsGift,
  daily,
  extra,
  dailyProgress,
  eventInfo,
  growSeconds,
  sellPrice,
  saleValue,
  type Need,
  type Game,
  type Order,
} from './engine.ts'
import { batchQuote, plan, requirements, seedBudget, shortages } from './planting.ts'
import { invited, pairs, photos } from './commissions.ts'
import { photograph } from './photoArt.ts'
import { flower, icon, cropArt, soil, wetSoil, ripeSoil } from './art.ts'
import { portrait, interior } from './atelier.ts'
import { neighbors } from './letters.ts'
import { keepsake, postcard } from './postcards.ts'
import { products, roofs, adLimit, adValue, used, type Market } from './market.ts'
import type { Clock } from './vault.ts'

export type Profile = {
  game: Game
  market: Market
  guide: number
  lights: number
  motion: boolean
  vibrate: boolean
  pin: OrderKind
}
const keys = ['deliver', 'daily', 'extra'] as const
// A number pins one returning customer's route, including portrait zero.
export type OrderKind = (typeof keys)[number] | number | { photo: number }
export type View = {
  data: Profile
  c: Clock
  status: string
  page: string
  focus: number
  exchangeDraft?: { id: number; flowers: number[] }
  batchCount?: number
  seedFromBatch?: boolean
  step?: number
  slot?: number
  labTip?: 'miss' | 'clue'
  confirmStock?: {
    type: 'craft' | 'sell'
    id: number
    risk: Need[]
    from: string
    scroll: number
    day: number
  }
}
const price = (n: number, gem = false, compact = false) =>
  `<span class="price" aria-label="${gem ? '보석' : '코인'} ${n}개">${icon(gem ? 'gem' : 'coin')}${compact && n > 9999 ? Math.floor(n / 1000) / 10 + '만' : n.toLocaleString('ko-KR')}</span>`
const reward = (o: { coins: number; gems: number }) =>
  price(o.coins) + (o.gems ? ' ' + price(o.gems, true) : '')
const bar = (n: number, max: number) => `<progress value="${Math.min(n, max)}" max="${max}"></progress>`
const ready = (g: Game, n: Need[]) => n.every((x) => g.stock[x.id] >= x.count)
const needs = (g: Game, n: Need[]) =>
  `<div class="needs">${n.map((x) => btn((x.id < 15 ? 'select:' : 'recipe:') + x.id, `${flower(x.id)}<span>${itemName(x.id)}<b>${g.stock[x.id]} / ${x.count}</b></span>`, g.stock[x.id] >= x.count ? 'have' : 'lack')).join('')}</div>`
export function current(g: Game, c: Clock, key: OrderKind) {
  if (typeof key === 'object') return commission(g, key.photo)
  if (typeof key === 'number') return neighborOrder(g, key)
  return key === 'deliver' ? story(g) : key === 'daily' ? daily(g, c.day) : extra(g)
}
const kinds = { deliver: '이야기', daily: '오늘', extra: '단골' }
const delivery = (g: Game, c: Clock, pin: OrderKind) =>
  typeof pin === 'object'
    ? 'photo:' + pin.photo
    : typeof pin === 'number'
      ? 'post:' + pin + ':' + received(g, pin)
      : pin === 'daily'
        ? 'daily:' + c.day + ':' + dailyProgress(g, c.day)
        : pin
const orderLabel = (g: Game, pin: OrderKind) =>
  typeof pin === 'object'
    ? '특별 의뢰'
    : typeof pin === 'number'
      ? '이웃 ' + (received(g, pin) + 1) + '/' + neighbors[pin].letters.length
      : kinds[pin] + (pin === 'deliver' ? ' ' + (g.orders + 1) + '/36' : '')
const names = ['꽃집', '도감', '확장', '미션', '상점']
const navIcons = ['house', 'book', 'grow', 'task', 'cart']
const tabs = (group: string[], titles: string[], page: string) =>
  `<div class="tabs">${titles.map((t, i) => btn('open:' + group[i], t, page === group[i] ? 'chosen' : '')).join('')}</div>`
const here = (g: Game) => stages[g.stage].name
export function groups(g: Game, c: Clock) {
  const { ripe, dry, empty, growing } = beds(g, c.now)
  return [ripe, dry, empty, growing]
}
export const batchHarvestLabel = (count: number) => '활짝 핀 꽃 수확 · ' + count + '송이'

// Use the unrounded deadline so even the shortest greenhouse crop shows all three stages.
export function plotState(g: Game, now: number, i: number) {
  const p = g.plots[i]
  if (!p) return { crop: g.selected, phase: 'empty', seconds: 0 } as const
  const { crop, ready } = p
  if (!ready) return { crop, phase: 'dry', seconds: 0 } as const
  const left = ready - now
  if (left <= 0) return { crop, phase: 'ripe', seconds: 0 } as const
  const duration = growSeconds(g, crop) * 1000
  const phase = left > (duration * 2) / 3 ? 'sprout' : left > duration / 3 ? 'bud' : 'opening'
  return { crop, phase, seconds: Math.ceil(left / 1000) } as const
}

export function forecastMarkup(g: Game, now: number) {
  const schedule = harvestSchedule(g, now)
  return schedule.length ? schedule.map(row => {
    const growing = row.growing
      ? row.growing + '송이 · ' + row.next + (row.last !== row.next ? '–' + row.last : '') + '초 후'
      : ''
    const detail = [row.ripe ? '수확 ' + row.ripe : '', growing, row.dry ? '물 필요 ' + row.dry : ''].filter(Boolean).join(' · ')
    return `<div class="forecastRow">${flower(row.crop)}<b>${itemName(row.crop)}</b><span>${detail}</span></div>`
  }).join('') : '<p>빈 밭에 씨앗을 심으면 수확 일정이 표시돼요.</p>'
}

export function plot(i: number, { crop, phase, seconds }: ReturnType<typeof plotState>) {
  const name = i + 1 + '번 밭 ' + itemName(crop)
  if (phase === 'empty')
    return btn(
      'plot:' + i,
      soil + '<span class="plus">+</span>',
      'plot empty',
      false,
      name + ' 심기',
    )
  const ripe = phase === 'ripe',
    dry = phase === 'dry'
  const ground = ripe ? ripeSoil : dry ? soil : wetSoil
  const flag = ripe
    ? '<span class="glint">✦</span>'
    : dry
      ? icon('drop')
      : `<small>${seconds}초</small>`
  return btn(
    'plot:' + i,
    ground + cropArt(crop, phase) + flag,
    'plot ' + (seconds ? 'growing ' : '') + phase,
    false,
    name + (ripe ? ' 수확' : dry ? ' 물 주기' : ' 돌보기'),
  )
}
export function home(v: View) {
  const { data: d, c } = v,
    g = d.game
  const alert = missions(g).some((m) => !g.claimed.includes(m.id) && m.count >= m.target) || !!journalProgress(g)?.ready
  const ev = eventInfo(g, c.now)
  const eventText =
    ev.status === 'failed'
      ? '재도전'
      : ev.status === 'won'
        ? '보상 받기'
        : ev.status === 'active'
          ? '<span>' +
            itemName(ev.crop) +
            '<br>' +
            ev.seconds +
            '초 · ' +
            ev.count +
            '/' +
            ev.target +
            '</span>'
          : '수확 도전'
  const hud = `<button class="brand" data-cmd="open:map"><strong>Bloom Haven</strong><span>${here(g)}  ›</span></button>
 <div class="balance">${btn('open:grow', price(g.coins, false, true), 'cash', false, '코인 ' + g.coins + '개 · 시설 확장') + btn('open:store', price(g.gems, true, true), 'cash', false, '보석 ' + g.gems + '개 · 상점')}</div>
 ${btn('open:settings', icon('gear'), 'gearBtn', false, '설정')}`
  const places =
    btn('open:orders', '', 'door', false, '꽃집 들어가기') +
    (onShelf(g) && !c.pending && !v.status && !c.warning
      ? btn(shelfEntry(g), '', 'lawnShelf', false, '정원 선반 꾸미기') : '') +
    btn('open:event', icon('star') + eventText, 'challenge ' + ev.status) +
    (c.pending ? btn('open:away', price(c.pending) + ' 받기', 'away') : '') +
    (v.status || c.warning ? btn('open:settings', v.status || '시계 확인', 'warning') : '')
  const pin = d.pin,
    o = current(g, c, pin)
  const nav = ['orders', 'book', 'grow', 'mission', 'store']
    .map((p, i) =>
      btn(
        'open:' + p,
        icon(navIcons[i]) + names[i],
        (i === 3 && alert) || (i === 0 && o && ready(g, o.needs)) ? 'dot' : '',
      ),
    )
    .join('')
  const { ripe, dry, growing } = beds(g, c.now)
  const guide = `<div class="gardenCounts" role="group" aria-label="전체 밭 관리">
    ${btn('quick:water', icon('drop') + '물 주기 <b>' + dry.length + '</b>', 'quick water', !dry.length, '마른 밭 ' + dry.length + '칸에 모두 물 주기')}
    <span role="status">${icon('grow')}성장 중 <b>${growing.length}</b></span>
    ${btn('quick:harvest', icon('basket') + '수확 <b>' + ripe.length + '</b>', 'quick harvest', !ripe.length, '피어난 꽃 ' + ripe.length + '송이 모두 수확')}</div>
    ${btn('open:help', '<b>?</b>', 'tips', false, '꽃밭 안내서')}`
  const card = o
    ? orderCard(g, c, pin, o)
    : pin === 'deliver' && g.orders === 36
      ? `<div class="customer collections">${collections(g)}${btn('open:win', icon('star') + '축제', 'festival', false, '꽃 축제 다시 보기')}</div>`
      : `<div class="customer">${icon('star')}<b>${pin === 'daily' ? '오늘의 주문 완료' : here(g) + ' 주문 완료'}</b>${pin === 'daily' ? btn('open:orders', '다른 주문', 'main') : btn('open:grow', '다음 지역', 'main')}</div>`
  const seed = crops[g.selected]
  const deck = `<div class="deck">${btn('open:seeds', flower(g.selected) + `<span><small>씨앗 선택  ›</small><b>${seed.name}</b>${seed.cost ? price(seed.cost) : '무료'} · ${growSeconds(g, g.selected)}초</span>`, 'picker')}
 ${btn('open:craft', flower(15) + '꽃다발', 'kit')}
 ${btn('open:batch', icon('grow') + '한꺼번에', 'kit')}</div>`
  return { hud, places, nav, guide, work: card + deck }
}

function orderAction(
  g: Game,
  c: Clock,
  pin: OrderKind,
  o: Order,
): [cmd: string, hint: string, verb: string, amount: string] {
  const step = nextStep(g, c.now, o.needs)
  switch (step.kind) {
    case 'deliver':
      return [delivery(g, c, pin), '준비 완료', '납품', price(o.coins)]
    case 'plan': {
      const { seeds, remaining, cost } = step.batch
      const count = seeds.length + remaining
      const kinds = [...new Set(seeds)]
      const hint =
        !remaining && kinds.length <= 2
          ? kinds.map((id) => itemName(id) + ' ' + seeds.filter((s) => s === id).length).join(' · ')
          : '더 심을 꽃 ' + count + '송이'
      return ['plan', hint, seeds.length + '칸 심기', cost ? price(cost) : '무료']
    }
    case 'select':
      return [
        'select:' + step.crop,
        itemName(step.crop) + ' 씨앗 고르기',
        '씨앗 선택',
        itemName(step.crop),
      ]
    case 'plant':
      return [
        'tend:plant',
        '빈 밭에 ' + itemName(step.crop) + ' 심기',
        '1칸 심기',
        crops[step.crop].cost ? price(crops[step.crop].cost) : '무료',
      ]
    case 'water':
    case 'harvest': {
      const list = step.ids.map((i) => g.plots[i]!.crop)
      const names = [...new Set(list)].map(itemName)
      const hint =
        names.length > 2
          ? names[0] + ' 외 ' + (names.length - 1) + '종'
          : names.length === 1
            ? names[0] + ' ' + list.length + '송이'
            : names.join(' · ')
      return step.kind === 'water'
        ? ['tend:water', hint, '물 주기', list.length + '칸']
        : ['tend:harvest', hint, '수확', list.length + '송이']
    }
    case 'care':
      return ['tend:care', itemName(g.plots[step.ids[0]]!.crop) + ' 성장 중', '돌보기', '빨리 키우기']
    case 'tie':
      return ['wrap:' + step.id, itemName(step.id) + ' ' + step.count + '다발 필요', '묶기', '한 다발']
    case 'full':
      return ['open:batch', '수확해서 밭을 비워요', '밭 관리', '한꺼번에']
    case 'funds': {
      const spare = requirements(g, o.needs).some((n, id) => g.stock[id] > n)
      if (spare) return ['open:bag', '씨앗값이 부족해요', '재고 판매', '남는 꽃']
      const hint = '무료 데이지를 키워 팔아요'
      return g.selected === 0
        ? ['open:batch', hint, '밭 관리', '한꺼번에']
        : ['select:0', hint, '씨앗 선택', '데이지']
    }
  }
}

// Only one portrait appears on the garden card. Keep its clip-path ID stable
// so refreshes don't detach a focused button or interrupt a touch.
const gardenFaces: string[] = []
function orderCard(g: Game, c: Clock, pin: OrderKind, o: Order) {
  const label = orderLabel(g, pin) + ' · ' + o.customer
  const [cmd, hint, verb, amount] = orderAction(g, c, pin, o)
  const info = `<span class="face">${(gardenFaces[o.avatar] ??= portrait(o.avatar))}</span>
    <span class="orderText"><small>${label} ›</small><b>${o.title}</b><span>${hint}</span></span>`
  return `<div class="customer">
    ${btn('open:orders', info, 'orderInfo', false, label + ' · ' + o.title + ' · ' + hint + ' · 주문 보기')}
    ${btn(cmd, verb + '<small>' + amount + '</small>', (ready(g, o.needs) ? 'main' : 'honey') + ' next')}
  </div>`
}

function collections(g: Game, detail = false) {
  const shown = shownCount(g)
  const ribbons = (g.exhibits ?? []).reduce((n, entry) => n + record(entry), 0)
  const allRibbons = briefs.length * 3
  const gifts = neighbors.filter((_, id) => ownsGift(g, id)).length
  const link = (page: string, art: string, name: string, tally: string, done: boolean, goal: string) =>
    btn(
      'open:' + page,
      icon(art) +
        `<span>${name}<small>${done ? '✓ ' : ''}${tally}</small></span>` +
        (detail ? '<span class="goal">' + goal + ' ›</span>' : ''),
      'collection' + (done ? ' complete' : ''),
      false,
      name + ' ' + tally + (done ? ' 완료' : '') + (detail ? ' · ' + goal : ''),
    )
  const missing = photos.length - (g.photos?.length ?? 0)
  const remainingTeams = pairs.filter(
    (pair, i) => pair.after === undefined && !g.photos?.some((id) => photos[id].pair === i),
  ).length
  const goal = remainingTeams
    ? '단체 사진까지 ' + remainingTeams + '팀'
    : missing
      ? '남은 사진 ' + missing + '장'
      : '사진첩 다시 보기'
  const fair = g.fairPhoto
    ? '기념사진 완성'
    : '꽃 ' + varieties(g.exhibits ?? []).size + '/' + crops.length + '종'
  return (
    link(
      'album',
      'mail',
      '이웃 엽서',
      tally(g),
      collected(g) === totalLetters,
      '장식 ' + gifts + '/' + neighbors.length + ' · 이웃마다 3장',
    ) +
    link('studio', 'camera', '특별 의뢰', photoTally(g), !missing, goal) +
    link(
      'gallery',
      'medal',
      '전시회',
      shown + '/' + briefs.length,
      ribbons === allRibbons && !!g.fairPhoto,
      '리본 ' + ribbons + '/' + allRibbons + ' · ' + fair,
    )
  )
}

function helper(g: Game, o: Order | null, summaryShown = false) {
  if (!g.shop || !o || ready(g, o.needs)) return ''
  const p = plan(g, o.needs)
  if (!p.seeds.length)
    return p.remaining
      ? '<p>밭이 가득 찼어요. 수확하면 필요한 꽃을 더 심을 수 있어요.</p>'
      : ingredients(g, o.needs).some((r) => r.stock < r.need)
        ? '<p>밭에 있는 꽃을 수확해 주세요.</p>'
        : '<p>재료가 모였어요. 꽃다발을 묶어 주세요.</p>'
  const summary =
    summaryShown && !p.remaining
      ? ''
      : [...new Set(p.seeds)]
          .map((i) => '<span>' + itemName(i) + ' ' + p.seeds.filter((id) => id === i).length + '</span>')
          .join('')
  return `<div class="assist"><small class="seedList">${summary}${p.remaining ? '<span>다음에 ' + p.remaining + '송이 더 필요해요</span>' : ''}</small>
 ${btn('plan', '주문에 맞춰 심기 · ' + p.seeds.length + '칸 ' + price(p.cost), 'alt full', p.cost > g.coins)}
 ${p.cost > g.coins ? '<small>코인이 부족해요. 낱개로 심거나 보관함에서 꽃을 팔아 보세요.</small>' : ''}</div>`
}

function comparison(g: Game, o: Order) {
  const rows = ingredients(g, o.needs)
  if (!rows.length || ready(g, o.needs)) return ''
  const remaining = rows.reduce((sum, row) => sum + row.missing, 0)
  const title = remaining ? '더 심을 꽃 ' + remaining + '송이' : '더 심을 꽃 없음'
  return `<table class="ingredients"><caption>${title}</caption>
    <thead><tr><th>꽃</th><th>필요</th><th>보유</th><th>밭</th><th>더 심기</th></tr></thead>
    <tbody>${rows
      .map(
        ({ id, need, stock, planted, missing }) =>
          `<tr><th scope="row">${flower(id)}${itemName(id)}</th><td>${need}</td><td>${stock}</td>
        <td>${planted}</td><td class="${missing ? 'short' : ''}">${missing}</td></tr>`,
      )
      .join('')}</tbody></table>
    ${o.needs.some((n) => n.id >= crops.length) ? '<small>낱송이와 아직 묶지 않은 꽃다발의 재료를 합쳤어요.</small>' : ''}`
}

export function orderAssist(v: View, o: Order) {
  const { game: g, pin } = v.data
  if (g.shop && plan(g, o.needs).seeds.length) return helper(g, o)
  const [cmd, hint, verb, amount] = orderAction(g, v.c, pin, o)
  return cmd.startsWith('tend:') || cmd.startsWith('wrap:')
    ? btn(cmd, hint + ' · ' + verb + (cmd === 'tend:plant' ? ' ' + amount : ''), 'alt full next')
    : helper(g, o)
}

function orders(g: Game, v: View) {
  const active = v.data.pin
  const o = current(g, v.c, active)
  const duo = typeof active === 'object' ? photos[active.photo].pair : undefined
  const status =
    duo !== undefined
      ? btn('pair:' + duo, '‹ ' + pairs[duo].title + ' · 꽃다발 바꾸기', 'link')
      : typeof active === 'number'
        ? btn('route:' + active, '‹ ' + neighbors[active].title + ' · ' + orderLabel(g, active), 'link')
        : active === 'daily'
          ? '오늘 ' + dailyProgress(g, v.c.day) + '/3 · 한국 시간 자정 갱신'
          : active === 'extra'
            ? '단골 주문 ' + g.extras + '건 완료 · 횟수 제한 없음'
            : here(g) + ' · 이야기 주문 ' + g.orders + '/36 완료'
  const festival = g.orders === 36
  const links = festival
    ? `<div class="collections${o ? '' : ' goals'}">${collections(g, !o)}</div>`
    : ''
  const tabs = `<div class="tabs">${keys
    .map((k) =>
      btn('pin:' + k, festival && k === 'deliver' ? '축제' : kinds[k], active === k ? 'chosen' : ''),
    )
    .join('')}</div>`
  const inside = '<div class="inside">' + interior(g.shop, v.data.market.decor) + '</div>'
  const heading = typeof active !== 'string' ? status : '<p>' + status + '</p>'
  const tools = `<div class="row">${btn('open:craft', '꽃다발 만들기', 'alt') + btn('open:bag', '재고 판매', 'alt')}</div>${exchangeLink(g)}`
  if (!o) {
    const more =
      active === 'daily'
        ? '<p>오늘 주문을 다 마쳤어요. 내일 새 손님이 찾아와요.</p>'
        : festival
          ? btn('open:win', '꽃 축제 다시 보기', 'main full')
          : btn('open:grow', '다음 지역 열기', 'main full')
    return inside + tabs + heading + links + more + tools
  }
  const sale = saleValue(g, o.needs)
  const premium =
    active === 'daily'
      ? `<small>따로 팔면 ${sale}코인 · 납품하면 ${o.coins - sale}코인 더!</small>`
      : ''
  const face = duo === undefined ? '<div class="face">' + portrait(o.avatar) + '</div>' : faces(duo)
  return `${tabs}${links}${heading}
    <div class="box request"><div class="line">${face}<div><small>${o.customer}</small><h3>${o.title}</h3></div></div>
      <p>“${o.line}”</p><div id="orderAssist">${orderAssist(v, o)}</div><small>보유 / 주문 · 눌러서 씨앗이나 재료 확인</small>${needs(g, o.needs)}
      <div class="line between"><b>보상 ${reward(o)}</b>${btn(delivery(g, v.c, active), '납품하기', 'main', !ready(g, o.needs))}</div>
      ${premium}${comparison(g, o)}
    </div>
    ${!g.shop ? btn('open:grow', '꽃집을 넓혀 주문에 맞춰 심기 ›', 'link full') : ''}
    ${tools}${inside}`
}

const totalLetters = neighbors.reduce((n, r) => n + r.letters.length, 0)
const collected = (g: Game) => (g.letters ?? []).reduce((n, count) => n + count, 0)
const tally = (g: Game) => collected(g) + '/' + totalLetters
const albumLink = (g: Game) => btn('open:album', '이웃 엽서 ' + tally(g) + '  ›', 'honey full')

function album(g: Game, pin: OrderKind) {
  const complete = neighbors.filter((_, id) => ownsGift(g, id)).length
  const rows = neighbors
    .map((route, id) => {
      const count = received(g, id)
      const done = ownsGift(g, id)
      let status = count ? '이어서' : '시작'
      if (pin === id) status = '선택 중'
      if (done) status = g.keepsake === id ? '전시 중' : '완료'
      return btn(
        'route:' + id,
        `
      <span class="face">${portrait(id)}</span>
      <span><b>${customers[id]}</b><small>${route.title}</small></span>
      <strong>${done ? keepsake(id) : ''}${status} · ${count}/${route.letters.length}</strong>`,
        'neighbor' + (pin === id ? ' pinned' : done ? ' done' : ''),
      )
    })
    .join('')
  return `<div class="line between"><b>감사 엽서 ${tally(g)}</b><b>정원 장식 ${complete}/${neighbors.length}</b></div>
    ${bar(collected(g), totalLetters)}
    ${
      complete === neighbors.length
        ? '<div class="box highlight"><h3>엽서 한 권을 다 채웠어요!</h3><p>“첫 데이지부터 오늘까지, 우리 곁에 늘 꽃이 있었어요. 이번엔 우리가 꽃집으로 놀러 갈게요.”<br>— 여덟 이웃이 함께</p></div>'
        : '<p>이웃을 골라 꽃을 전하면 엽서가 와요. 세 번째엔 정원 장식도 받아요. 기한은 없으니 천천히 둘러보세요.</p>'
    }
    ${studioLink(g)}<div class="neighbors">${rows}</div>
    ${btn('open:orders', '꽃집으로', 'alt full')}`
}

function gift(g: Game, id: number) {
  const equipped = g.keepsake === id
  return `<div class="box line gift">${keepsake(id)}
    <div><small>${equipped ? '정원에 전시 중' : ownsGift(g, id) ? '받은 장식' : '엽서 3장 보상'}</small>
    <h3>${neighbors[id].gift}</h3></div>
    ${ownsGift(g, id) ? btn('display:' + (equipped ? 'off' : id), equipped ? '보관' : g.keepsake === undefined ? '정원에 놓기' : '바꿔 놓기', 'main') : icon('lock')}</div>`
}

function routePage(g: Game, id: number) {
  const route = neighbors[id]
  const count = received(g, id)
  const chapters = route.letters
    .map((letter, step) => {
      const done = step < count
      const locked = step > count
      const status = done ? '엽서 읽기' : locked ? '앞 주문 완료 후' : '주문 보기'
      return btn(
        done ? 'note:' + id + ':' + step : locked ? 'locked' : 'visit:' + id,
        `${done ? postcard(id, step) : ''}<b>${step + 1}. ${letter.title}</b><span>${status}</span>`,
        'between line full ' + (done ? 'alt' : 'main'),
        locked,
      )
    })
    .join('')
  return `${btn('open:album', '‹ 이웃 엽서 ' + tally(g), 'link')}
    <div class="line"><div class="face">${portrait(id)}</div>
    <div><small>${customers[id]} · 엽서 ${count}/${route.letters.length}</small><h2>${route.title}</h2></div></div>
    ${bar(count, route.letters.length)}${chapters}${gift(g, id)}
    <p>${ownsGift(g, id) ? '정원에는 장식 하나를 놓을 수 있어요. 바꾼 장식은 여기서 다시 꺼내세요.' : '주문을 고르면 농장에 표시돼요. 다른 이웃을 만나도 엽서와 재고는 그대로 남아요.'}</p>`
}

function notePage(g: Game, id: number, step: number) {
  const route = neighbors[id]
  if (!Number.isInteger(step) || step < 0 || step >= received(g, id)) return routePage(g, id)
  const letter = route.letters[step]
  return `<article class="box letter">
    ${postcard(id, step)}
    <small>${route.title} · ${step + 1}/${route.letters.length}</small><h2>${letter.title}</h2>
    <p>${letter.reply}</p>
    <div class="line">
      ${g.framed?.id === id && g.framed.step === step
        ? btn('frame:off', '엽서 보관', 'alt', false, '정원 선반에서 엽서 보관')
        : btn('frame:' + id + ':' + step, '엽서 걸기', 'alt', false, '정원 선반에 엽서 걸기')}
      <div class="face">${portrait(id)}</div>${customers[id]} 드림</div>
    <details><summary>그날의 주문 다시 보기</summary>“${letter.line}”
      <small>${letter.needs.map((n) => itemName(n.id) + ' × ' + n.count).join(' · ')}</small>
    </details>
  </article>
  ${ownsGift(g, id) ? gift(g, id) : btn('visit:' + id, '다음 주문 · ' + route.letters[received(g, id)].title, 'main full')}
  <div class="row">${btn('route:' + id, '이야기 목록', 'alt') + btn('open:album', '이웃 엽서 ' + tally(g), 'honey')}</div>`
}

const photoTally = (g: Game) => (g.photos?.length ?? 0) + '/' + photos.length
const studioLink = (g: Game) =>
  g.orders === 36
    ? btn('open:studio', icon('book') + '특별 의뢰 · 사진첩 ' + photoTally(g) + '  ›', 'alt full')
    : ''
const faces = (index: number) =>
  `<span class="duo">${portrait(pairs[index].left)}${portrait(pairs[index].right)}</span>`
const contents = (list: Need[]) => list.map((n) => itemName(n.id) + ' × ' + n.count).join(' · ')

function studio(g: Game, pin: OrderKind) {
  const ids = g.photos ?? []
  const starts = pairs.filter((p) => p.after === undefined).length
  const first = ids.filter(
    (id, i) =>
      photos[id].after === undefined &&
      ids.findIndex((other) => photos[other].pair === photos[id].pair) === i,
  )
  const joined = first.length
  function section(initial: boolean) {
    return pairs
      .map((pair, i) => {
        if ((pair.after === undefined) !== initial || !invited(ids, i)) return ''
        const count = ids.filter((id) => photos[id].pair === i).length
        const pinned = typeof pin === 'object' && photos[pin.photo].pair === i
        return btn(
          'pair:' + i,
          `${faces(i)}<b>${pair.title}</b><small>${pairName(i)}</small>
        <strong>${pinned ? '선택 중' : count === 2 ? '사진 보기' : '의뢰'} · ${count}/2</strong>`,
          'neighbor session' + (pinned ? ' pinned' : count === 2 ? ' done' : ''),
        )
      })
      .join('')
  }
  const follow = section(false)
  return `<div class="line between"><h3>기념사진 ${photoTally(g)}</h3>${btn('open:orders', '꽃집으로 ›', 'link')}</div>
    ${
      joined === starts
        ? `<article class="print">${photograph(first)}<h3>${ids.length === photos.length ? '마지막 한 장까지 다 모았어요!' : '네 팀이 한자리에 모였어요!'}</h3>
    <p>${ids.length === photos.length ? '사진첩을 덮으려니 꽃잎 하나가 툭 떨어졌어요. 첫 축제 날부터 간직한 데이지예요.' : '이번엔 하늘도 늦지 않았어요. 다 같이 셋을 세고 줄을 당겼거든요.'}</p>
    <small>처음 보낸 꽃 · ${first.map((id) => photos[id].name).join(' · ')}</small></article>`
        : `<p>네 팀에 한 번씩 배달하면 단체 사진을 받아요. 팀마다 처음 고른 꽃으로 사진을 꾸며요.</p>${bar(joined, starts)}`
    }
    <h3>첫 만남 · ${joined}/${starts}팀</h3>
    <div class="neighbors">${section(true)}</div>
    <h3>다음 초대 · ${pairs.filter((p, i) => p.after !== undefined && invited(ids, i)).length}/${pairs.length - starts}팀</h3>
    ${follow ? '<div class="neighbors">' + follow + '</div>' : '<p>첫 만남에서 고른 꽃다발에 따라 다른 팀이 찾아와요. 두 가지 다 해 볼 수 있어요.</p>'}
    ${albumLink(g)}`
}

function pairPage(g: Game, pin: OrderKind, index: number) {
  const pair = pairs[index]
  const choices = pair.designs
    .map((design, i) => {
      const id = index * 2 + i
      if (g.photos?.includes(id))
        return btn(
          'print:' + id,
          photograph(id) + '<b>' + design.name + '</b><small>사진 보기 ›</small>',
          'savedPrint full',
        )
      const order = commission(g, id)!
      const missing = shortages(g, design.needs)
      const cost = missing.reduce((s, n, i) => s + n * crops[i].cost, 0)
      const count = missing.reduce((s, n) => s + n, 0)
      const next = pairs.findIndex((p) => p.after === id)
      const chosen = typeof pin === 'object' && pin.photo === id
      const prep = ready(g, order.needs)
        ? '바로 납품 가능'
        : count
          ? '더 심을 꽃 ' + count + '송이 · ' + price(cost)
          : '밭과 작업대 확인'
      return `<div class="box ${chosen ? 'highlight' : ''}">
      <div class="line between"><h3>${design.name}</h3><b>${reward(order)}</b></div>
      <div class="arrangement">${design.needs.map((n) => `<span>${flower(n.id)}${itemName(n.id)} × ${n.count}</span>`).join('')}</div>
      <small>${prep}</small>
      ${btn('choose:' + id, chosen ? '선택한 의뢰 보기' : '이렇게 꾸미기', 'main full')}
      ${next >= 0 ? '<small>다음 초대 · ' + pairName(next) + ' · ' + pairs[next].title + '</small>' : ''}
    </div>`
    })
    .join('')
  return `${btn('open:studio', '‹ 사진첩 ' + photoTally(g), 'link')}
    <div class="line">${faces(index)}<div><small>${pairName(index)}</small><h2>${pair.title}</h2></div></div>
    <p>“${pair.line}”</p>
    <small>기한은 없어요. 납품 전엔 언제든 바꿀 수 있고 두 사진을 모두 모을 수 있어요.</small>${choices}`
}

function printPage(g: Game, id: number) {
  const shot = photos[id]
  const next = pairs.findIndex((p) => p.after === id)
  return `<article class="print">${photograph(id)}
    <small>${pairName(shot.pair)} · ${pairs[shot.pair].title}</small>
    <h2>${shot.name}</h2><p>${shot.caption}</p><small>${contents(shot.needs)}</small></article>
    ${next < 0 ? '' : btn('pair:' + next, '다음 초대 · ' + pairs[next].title + ' ›', 'main full')}
    <div class="row">${btn('pair:' + shot.pair, '두 사람의 의뢰', 'alt') + btn('open:studio', '사진첩 ' + photoTally(g), 'honey')}</div>`
}

function workshop(g: Game, v: View, order: Order | null) {
  const needsList = order?.needs ?? []
  const single = v.page === 'recipe'
  const hasBouquets = needsList.some((n) => n.id >= crops.length)
  const filtered = v.page === 'craft' && hasBouquets
  const reserved = requirements(g, needsList)
  const remaining = shortages(g, needsList).flatMap((n, id) => (n ? [itemName(id) + ' ' + n] : []))
  const list = bouquets
    .map((b, i) => {
      const n = crops.length + i
      if ((single && n !== v.focus) || (filtered && !reserved[n])) return ''
      const open = b.stage <= g.stage
      const left = Math.max(0, reserved[n] - g.stock[n])
      const done = filtered && !left
      const progress = left ? ' · ' + left + '개 더 필요' : ''
      const info = filtered ? '주문 ' + reserved[n] + '개' : '판매 ' + price(sellPrice(g, n))
      return `<div class="box ${open ? '' : 'locked'}"><div class="line">${flower(n)}
        <div><h3>${b.name}${progress}</h3><small>보유 ${g.stock[n]}개 · ${info}</small></div></div>
        ${open ? (done ? '' : needs(g, b.needs)) + btn('craft:' + n, done ? '수량 준비 완료' : '한 다발 묶기', 'main full', done || !ready(g, b.needs)) : '<p>' + stages[b.stage].name + '에서 열려요.</p>'}</div>`
    })
    .join('')
  const header = order
    ? `<div class="box highlight"><h3>${order.title}</h3>
    <p>${
      remaining.length
        ? '더 심을 꽃 · ' + remaining.join(' · ')
        : ready(g, needsList)
          ? '모두 준비했어요. 주문을 확인하고 납품하세요.'
          : reserved.some((n, id) => id < crops.length && g.stock[id] < n)
            ? '필요한 꽃을 모두 심었어요. 수확을 마쳐 주세요.'
            : '재료가 다 모였어요. 꽃다발을 묶어 주세요.'
    }</p>
    ${remaining.length ? helper(g, order, true) : ''}</div>`
    : ''
  return (
    '<div class="line between">' +
    btn('open:orders', '‹ 주문 확인', 'link') +
    (single ? '' : exhibitionLink(g, true)) +
    '</div>' +
    (hasBouquets ? tabs(['craft', 'all'], ['선택한 주문', '전체 꽃다발'], v.page) : '') +
    (filtered ? header : single ? '' : '<p>전체 꽃다발 · 재료를 누르면 씨앗을 고를 수 있어요.</p>') +
    list
  )
}

function stockWarning(v: View, order: Order) {
  const { id, type, risk } = v.confirmStock!
  const sell = type === 'sell'
  const verb = sell ? '판매' : '제작'
  return `<div class="box"><div class="line">${flower(id)}<h3>${itemName(id)} ${verb} ${sell ? price(sellPrice(v.data.game, id)) : ''}</h3></div>
    <p>‘${order.title}’에 쓸 재고가 줄어들어요. 그래도 ${sell ? '팔까요?' : '묶을까요?'}</p>
    <b>${contents(risk)}</b></div>
    <div class="row">${btn('keep', '남겨 두기', 'main') + btn('spend', '그래도 ' + verb, 'alt')}</div>`
}
function inventory(g: Game, page: string, order: Order | null) {
  const reserved = requirements(g, order?.needs ?? [])
  const shelf = page === 'bag',
    seeds = page === 'seeds'
  const count = [...g.harvested, ...g.crafted]
  const empty = seedBudget(g).empty
  const rows = [...crops, ...bouquets]
    .map((it, id) => {
      if ((seeds && id >= 15) || (shelf && !g.stock[id])) return ''
      const open = it.stage <= g.stage
      const priceTag =
        id < 15
          ? (crops[id].cost ? price(crops[id].cost) : '무료') + ' · ' + growSeconds(g, id) + '초'
          : '꽃다발'
      return btn(
        shelf ? 'sell:' + id : (id < 15 ? 'select:' : 'recipe:') + id,
        flower(id) +
          `<b>${it.name}</b>${
            !open
              ? `<small>${stages[it.stage].name}</small>`
              : shelf
                ? `<small>보유 ${g.stock[id]}개</small>${reserved[id] ? `<small class="reserve">주문용 ${Math.min(g.stock[id], reserved[id])}개</small>` : ''}<strong>판매 ${price(sellPrice(g, id))}</strong>`
                : `<small>${priceTag}</small><small>${seeds ? '수확 재고 ' + g.stock[id] : '누적 ' + count[id]}</small>`
          }${seeds && open ? '<small class="seedBudget">' + (empty ? '지금 ' + seedBudget(g, id).ids.length + '/' + empty + '칸 가능' : '빈 밭 없음') + '</small>' : ''}${crops[id]?.rare ? '<em>희귀</em>' : ''}`,
        'item ' +
          (!open
            ? 'locked'
            : seeds && id === g.selected
              ? 'selected'
              : !count[id] && !seeds
                ? 'unknown'
                : ''),
        !open,
      )
    })
    .join('')
  return (
    (seeds ? '' : tabs(['book', 'bag'], ['도감', '재고 판매'], page)) +
    `<p>${shelf ? '한 번에 한 개씩 팔아요. 선택한 주문에 쓸 재고는 팔기 전에 한 번 더 물어봐요.' : seeds ? '빈 밭 ' + empty + '칸 · ' + price(g.coins) + ' 보유. 씨앗값은 심을 때 한 번씩 들어요. 데이지는 무료예요.' : '수집 ' + count.filter(Boolean).length + '/23 · 꽃은 수확하고 꽃다발은 만들면 색이 채워져요.'}</p>` +
    (page === 'book' ? labLink(g) : '') +
    (page === 'book' && g.stage ? btn(shelfEntry(g), '정원 선반 꾸미기  ›', 'honey full') : '') +
    (page === 'book' && g.orders === 36 ? studioLink(g) + albumLink(g) : '') +
    (rows
      ? '<div class="inventory">' + rows + '</div>'
      : '<div class="box">아직 팔 꽃이 없어요. 밭에서 꽃을 수확해 보세요.</div>')
  )
}
function facilities(g: Game, v: View) {
  const opts = upgrades(g),
    next = opts[3]
  const area = (i: number) =>
    `<div class="box ${i === g.stage ? 'highlight' : ''}"><h3>${i + 1}. ${stages[i].name} ${g.stage > i ? '✓' : g.stage === i ? '· 현재' : ''}</h3><p>${stages[i].description}</p><div class="line mini">${crops.map((c, id) => (c.stage === i ? flower(id) : '')).join('')}</div>${bar(Math.max(0, g.orders - i * 6), 6)}${i <= g.stage ? btn('open:journal', '정원 일지 도장 ' + [i * 2, i * 2 + 1].filter(id => journalEarned(g, id)).length + '/2  ›', 'alt full') : ''}</div>`
  const upgrade = (i: number) => {
    const u = opts[i]
    return `<div class="box ${i === 3 ? 'highlight' : ''}"><div class="line between"><h3>${i === 3 && !u.max ? '다음 지역 · ' : ''}${u.name}</h3>${u.max ? '<small>완료</small>' : btn(u.type, price(u.cost) + (i === 3 ? ' 열기' : ' 확장'), 'main', !!u.locked || u.cost > g.coins)}</div><p>${u.description}${u.type === 'shop' ? ' · 주문에 맞춰 심기' : ''}</p>${u.locked ? '<small>필요 조건 · ' + u.locked + '</small>' : u.cost > g.coins ? '<small>코인 ' + (u.cost - g.coins) + '개가 더 필요해요.</small>' : ''}</div>`
  }
  return (
    tabs(['grow', 'map'], ['시설과 지역', '마을 지도'], v.page) +
    (v.page === 'map'
      ? stages.map((s, i) => area(i)).join('') + btn('open:grow', '확장하기', 'main full')
      : `<p>${here(g)} · ${price(g.coins)} 보유</p>${upgrade(3)}${next.max && g.orders === 36 ? btn('open:win', '꽃 축제 보기', 'honey') : ''}
 <div class="inside">${interior(g.shop, v.data.market.decor)}</div>${[0, 1, 2].map(upgrade).join('')}`)
  )
}
function journalView(g: Game) {
  const live = journalProgress(g)
  const earned = g.journal?.earned.length ?? 0
  const active = live ? `<div class="box journalActive"><h3>진행 중 · ${journals[live.id].name}</h3>
    <p>시작한 뒤 새로 수확하거나 제작한 꽃만 기록돼요. 시간 제한도 재고 제출도 없어요.</p>
    ${live.goals.map(n => `<div class="journalGoal"><div class="line between">${btn((n.id < crops.length ? 'select:' : 'recipe:') + n.id, flower(n.id) + itemName(n.id), 'alt') }<strong>${n.done}/${n.count}</strong></div>${bar(n.done, n.count)}</div>`).join('')}
    ${btn('journalClaim:' + live.id, '도장 받고 ' + journalReward(live.id) + '코인 받기', 'main full', !live.ready)}
    ${btn('close', '밭으로 돌아가기', 'alt full')}${btn('journalCancel:' + live.id, '이 일지 중단 · 진행 초기화', 'link full')}</div>` : ''
  return `<div class="box journalHead"><h3>마을 도장 ${earned}/${journals.length}</h3>
    <p>여섯 마을을 여행하며 정원 관찰과 꽃다발 기록에 도전해요. 각 기록을 마치면 도장과 코인을 한 번만 받아요.</p>${bar(earned, journals.length)}</div>
    ${active}${stages.map((stage, i) => `<section class="box"><div class="line between"><h3>${stage.name}</h3><b>${[i * 2, i * 2 + 1].filter(id => journalEarned(g, id)).length}/2</b></div>
    <div class="journalCards">${[i * 2, i * 2 + 1].map(id => {
      const done = journalEarned(g, id), selected = live?.id === id
      const locked = journalRegion(id) > g.stage
      return `<div class="journalCard ${done ? 'stamped' : locked ? 'locked' : ''}"><span class="journalStamp tone${i}" aria-hidden="true">${flower(journals[id].goals[0].id)}</span>
       <b>${journals[id].name}</b><small>${journals[id].goals.map(n => itemName(n.id) + ' ×' + n.count).join(' · ')}</small>
       ${done ? '<strong class="journalDone">✓ 도장 획득</strong>' : btn('journalStart:' + id, locked ? '마을 잠김' : selected ? '기록 중' : live ? '다른 일지 진행 중' : '기록 시작', 'main full', locked || !!live)}</div>`
    }).join('')}</div></section>`).join('')}`
}
function taskView(g: Game, v: View) {
  const e = eventInfo(g, v.c.now)
  const state = { idle: '도전 준비', failed: '시간이 다 됐어요', won: '도전 성공!', active: '수확 중' }[
    e.status
  ]
  const active = e.status === 'active',
    won = e.status === 'won'
  const top = tabs(['mission', 'event', 'journal'], ['미션', '수확 도전', '정원 일지'], v.page)
  if (v.page === 'journal') return top + journalView(g)
  if (v.page === 'event')
    return (
      top +
      `<div class="box center"><h2>${state}</h2>${flower(e.crop)}
 <h3>${itemName(e.crop)} ${e.count} / ${e.target}송이</h3>${bar(e.count, e.target)}
 <p>${active ? '남은 시간 <span id="eventSeconds">' + e.seconds + '</span>초' : won ? '보상을 받아 다음 도전을 열어요.' : (e.status === 'failed' ? '다시 해도 꽃은 그대로 남아요. ' : '') + e.seconds + '초 안에 목표만큼 수확해요. 도중에 나가도 시간은 흘러요.'}</p>
 <p>보상 ${reward(e)} · 누적 성공 ${g.wins}회</p>
 ${btn(won ? 'finish' : active ? 'close' : 'start', won ? '보상 받기' : active ? '밭으로 돌아가기' : e.status === 'failed' ? '다시 도전' : '시작하기', 'main full')}</div>
 <p>밭에 미리 꽃을 심어 두세요. 수확한 순간만 세고 도전이 끝나도 꽃은 팔 수 있어요. 참가비는 없어요.</p>`
    )
  const all = missions(g)
  const rank = (m: (typeof all)[number]) => (g.claimed.includes(m.id) ? 2 : m.count >= m.target ? 0 : 1)
  return (
    top +
    `<p>미션 ${g.claimed.length} / ${all.length}개 보상 수령</p>` +
    all
      .sort((a, b) => rank(a) - rank(b))
      .map(
        (m) =>
          `<div class="box task"><div class="line between"><b>${m.name}</b><small>${Math.min(m.count, m.target)} / ${m.target}</small></div>
 ${bar(m.count, m.target)}<div class="line between">${reward(m)}${btn('claim:' + m.id, ['받기', '진행 중', '받음'][rank(m)], 'main', rank(m) !== 0)}</div></div>`,
      )
      .join('')
  )
}
function market(v: View) {
  const { game: g, market: m } = v.data
  const top = tabs(['store', 'mock'], ['꾸미기', '모의 거래'], v.page)
  if (v.page === 'store')
    return (
      top +
      `<p>${reward(g)} · 미션과 주문으로 보석을 모아요.</p>` +
      roofs
        .map(
          (r, i) =>
            `<div class="box line between"><span class="swatch" style="background:${r.color}"></span><b>${r.name}</b>${btn('roof:' + i, m.decor === i ? '사용 중' : m.owned.includes(i) ? '설치' : price(r.price, true) + ' 구매', 'main', m.decor === i)}</div>`,
        )
        .join('') +
      `<div class="box"><h3>축제의 나비등</h3><p>꽃 축제 후에 꽃집 지붕 위로 황금 나비가 날아다녀요.</p>${btn('lights', !v.data.lights ? price(8000) + ' 구매' : v.data.lights === 1 ? '장식 끄기' : '다시 켜기', 'main', g.orders < 36)}</div>` +
      btn('open:grow', '코인으로 시설 확장', 'alt full')
    )
  return (
    top +
    `<p>실제 결제나 광고가 없는 테스트입니다. 상품은 이 저장 파일에서 한 번씩만 받아요.</p>` +
    products
      .map(
        (p, i) =>
          `<div class="box"><h3>${p.name}</h3><small>${p.sku}</small><div class="line between">${reward(p)}${btn('buy:' + i, p.price + (m.receipts.includes(p.sku) ? ' 완료' : ' 모의 구매'), 'honey', m.receipts.includes(p.sku))}</div></div>`,
      )
      .join('') +
    btn('restore', '이 기기에서 모의 구매 복원', 'alt full') +
    `<div class="box"><h3>선택형 보상 광고 · 모의</h3><p>오늘 ${used(m, v.c.day)} / ${adLimit}회 · 한 번에 ${price(adValue)}</p>${btn('ad', '모의 광고 체험', 'main', used(m, v.c.day) >= adLimit)}</div>`
  )
}
const titles: Record<string, string> = {
  pots: '정원 선반',
  frames: '정원 선반',
  gifts: '정원 선반',
  orders: '작은 꽃집',
  gallery: '꽃시장 전시회',
  design: '꽃시장 작업대',
  exhibited: '꽃시장 전시작',
  fairPhoto: '꽃시장 기념사진',
  studio: '특별 의뢰 · 사진첩',
  pair: '꽃다발 고르기',
  print: '둘이 찍은 기념사진',
  all: '꽃다발 작업대',
  reserve: '주문용 재고 확인',
  exchange: '꽃바구니 장터',
  exchangeDesign: '꽃바구니 꾸리기',
  album: '축제 후 · 이웃 엽서',
  route: '이웃 이야기',
  note: '감사 엽서',
  book: '꽃 도감',
  lab: '연구 화단',
  trial: '꽃무늬 교배',
  specimen: '품종 카드',
  bag: '보관함',
  seeds: '씨앗 고르기',
  grow: '마을 키우기',
  map: '마을 지도',
  mission: '미션',
  event: '수확 도전',
  journal: '마을 정원 일지',
  store: '상점',
  mock: '상점',
  settings: '설정',
  offline: '오프라인 플레이',
  away: '다시 오셨네요!',
  help: '꽃밭 안내서',
  craft: '꽃다발 작업대',
  recipe: '꽃다발 만들기',
  win: '달맞이 섬 꽃 축제',
  unlock: '새로운 꽃길',
  batch: '한꺼번에 가꾸기',
  confirm: '모의 결과 선택',
  locked: '다른 탭에서 플레이 중',
}
export function panel(v: View) {
  const d = v.data,
    g = d.game,
    c = v.c
  const content = () => {
    switch (v.page) {
      case 'pots':
      case 'frames':
      case 'gifts':
        return g.stage ? shelfPage(g, v.page, v.focus) : inventory(g, 'book', null)
      case 'lab':
      case 'trial':
      case 'specimen':
        return g.stage ? labPage(g, v.page, v.focus, v.labTip) : inventory(g, 'book', null)
      case 'gallery':
      case 'design':
      case 'exhibited':
      case 'fairPhoto':
        return g.orders === 36 ? exhibitionPage(g, v.page, v.focus, v.slot) : orders(g, v)
      case 'studio':
      case 'pair':
      case 'print':
        if (g.orders !== 36) return orders(g, v)
        if (v.page === 'pair' && pairs[v.focus] && invited(g.photos ?? [], v.focus))
          return pairPage(g, d.pin, v.focus)
        if (v.page === 'print' && g.photos?.includes(v.focus)) return printPage(g, v.focus)
        return studio(g, d.pin)
      case 'reserve': {
        const order = current(g, c, d.pin)
        return v.confirmStock && order ? stockWarning(v, order) : orders(g, v)
      }
      case 'album':
      case 'route':
      case 'note':
        if (g.orders !== 36) return orders(g, v)
        if (v.page === 'album' || !neighbors[v.focus]) return album(g, d.pin)
        return v.page === 'note' && v.step !== undefined
          ? notePage(g, v.focus, v.step)
          : routePage(g, v.focus)
      case 'exchange':
      case 'exchangeDesign': {
        const draft = v.exchangeDraft
        const o = current(g, c, d.pin)
        return exchangePage(g, v.page === 'exchangeDesign' ? draft?.id : undefined, draft?.flowers ?? [], o ? requirements(g, o.needs) : [])
      }
      case 'orders':
        return orders(g, v)
      case 'recipe':
      case 'all':
      case 'craft':
        return workshop(g, v, current(g, c, d.pin))
      case 'seeds':
      case 'book':
      case 'bag':
        return inventory(g, v.page, current(g, c, d.pin))
      case 'grow':
      case 'map':
        return facilities(g, v)
      case 'event':
      case 'journal':
      case 'mission':
        return taskView(g, v)
      case 'store':
      case 'mock':
        return market(v)
      case 'locked':
        return (
          '<p>다른 탭과 저장이 겹치지 않도록 잠시 멈췄어요. 먼저 연 탭을 닫거나 다른 화면으로 전환한 뒤 다시 불러오세요.</p>' +
          btn('retry', '다시 불러오기', 'main')
        )
      case 'confirm':
        return `<div class="box center"><h3>${v.focus < 0 ? '보상 광고' : products[v.focus].name}</h3><p>${v.focus < 0 ? price(adValue) : reward(products[v.focus])}</p><p>실제 요금이 청구되지 않아요.</p>${btn('success', '성공', 'main full') + btn('cancel', '취소', 'alt') + btn('failure', '실패', 'alt')}</div>`
      case 'batch': {
        const [ripe, dry] = groups(g, c)
        const budget = batchQuote(g, v.batchCount)
        const count = budget.ids.length
        const hint = budget.empty && count < budget.empty
          ? (count ? (budget.empty - count) + '칸은 비워 둬요. 현재 코인으로 최대 ' + budget.max + '칸 가능.' : '코인이 부족해요. 데이지는 무료로 심을 수 있어요.')
          : ''
        return `<p>원하는 동작을 골라요. 자라는 꽃은 밭에서 하나씩 눌러 더 빨리 키울 수 있어요.</p>
   ${btn('many:0', batchHarvestLabel(ripe.length), 'main full', !ripe.length)}
   ${btn('many:1', '물 주기 · ' + dry.length + '칸', 'main full', !dry.length)}
   <div class="box batchPlanner"><div class="line between">${flower(g.selected)}<div><b>${itemName(g.selected)}</b><small>물을 준 뒤 ${growSeconds(g, g.selected)}초</small></div>${btn('open:seeds', '씨앗 변경', 'alt')}</div>
   <div class="batchQuantity">${btn('batchCount:-1', '−', 'alt', count <= 1, '심을 수량 줄이기')}<strong aria-live="polite">${count}칸</strong>${btn('batchCount:1', '+', 'alt', !count || count >= budget.max, '심을 수량 늘리기')}${btn('batchCount:max', '최대', 'alt', !count || count >= budget.max, '가능한 최대 수량')}</div>
   ${btn('many:2', itemName(g.selected) + ' 심기 · ' + count + '/' + budget.empty + '칸 ' + price(budget.cost), 'honey full', !count)}${hint ? '<p class="budgetNote">' + hint + '</p>' : ''}</div>
   <div class="box batchForecast"><h3>수확 예정</h3><p>실제 밭의 수확 시각이에요. 물 주기 전에는 시간이 시작하지 않아요.</p><div id="harvestForecast">${forecastMarkup(g, c.now)}</div></div>${helper(g, current(g, c, d.pin))}`
      }
      case 'unlock':
        return `<div class="center"><h2>${here(g)}에 도착했어요!</h2><p>${stages[g.stage].description}</p><div class="line mini">${crops.map((x, i) => (x.stage === g.stage ? flower(i) : '')).join('')}</div><p>${crops
          .filter((x) => x.stage === g.stage)
          .map((x) => x.name)
          .join(' · ')}</p>${btn('open:seeds', '새 씨앗 보기', 'main')}${g.stage === 1 ? labLink(g) : ''}</div>`
      case 'win':
        return `<div class="center"><div class="inside">${interior(g.shop, d.market.decor)}</div><h2>여섯 마을이 꽃으로 이어졌어요!</h2><p>첫 데이지를 받았던 유나가 축제에 빵을 보내왔어요. 당신의 꽃집은 이제 여덟 이웃이 함께 가꾸는 정원이에요.</p><div class="box">이야기 주문 36 / 36 · 수확 ${g.harvested.reduce((a, b) => a + b)}송이<br>도감 ${[...g.harvested, ...g.crafted].filter(Boolean).length}/23 · 미션 보상 ${g.claimed.length}/50</div><p>축제가 끝난 뒤, 여덟 이웃에게서 새 주문이 왔어요.</p>${albumLink(g)}${studioLink(g)}${exhibitionLink(g)}${btn('open:mission', '남은 미션', 'alt') + btn('pin:extra', '단골 맞이하기', 'main')}</div>`
      case 'offline':
        return `<div id="offline">
 ${btn('open:settings', '‹ 설정', 'link')}
 <div class="box highlight"><h3 id="network" role="status"></h3>
 <p>${v.status ? '임시 플레이 중에는 진행 기록을 저장할 수 없어요. 창을 닫으면 이번 진행은 사라져요.' : '꽃밭과 손님 이야기, 그림과 소리를 받아 두면 인터넷 없이도 플레이할 수 있어요. 약 1MB가 필요해요.'}</p>
 <p id="download-note" role="status"></p>
 ${btn('offline:download', '오프라인 파일 받기', 'main full') + btn('offline:apply', '저장하고 새 버전으로 열기', 'main full')}</div>
 <div class="box"><h3>홈 화면에 추가</h3>
 <p>브라우저 메뉴에서 ‘앱 설치’나 ‘홈 화면에 추가’를 선택하세요. iPhone에서는 Safari의 공유 메뉴를 열어 보세요.</p>
 ${btn('offline:install', '꽃집 설치', 'alt full')}
 <small>진행 기록은 브라우저나 앱마다 다를 수 있어요. 홈 화면에서 처음 열 때 오프라인 준비 상태를 확인해 주세요. 사이트 데이터를 지우면 진행 기록도 사라져요.</small></div>
 ${btn('offline:clear', '오프라인 파일만 지우기', 'link full')}</div>`
      case 'settings':
        return `${btn('open:offline', '오프라인 · 홈 화면에 추가 ›<small id="network"></small>', 'alt full offlineLink')}
 <div class="box"><h3>${v.status || '이 브라우저에 자동 저장 중'}</h3><p>${here(g)} · 주문 ${g.orders}/36 · 저장 버전 1</p>
 ${c.warning ? '<p>시계가 크게 바뀌어 시간 보상을 잠시 멈췄어요. 기기의 날짜와 시간을 확인해 주세요. 재배는 계속할 수 있어요.</p>' : ''}
 <p>꽃집을 비운 동안 3분마다 1코인, 최대 80개. 20초 플레이하면 적립 한도가 다시 차요. 이틀이 넘으면 꽃만 자라요. 날짜를 연달아 바꾸면 일일 주문과 광고 한도 갱신이 늦어질 수 있어요.</p>
 ${c.pending ? btn('open:away', '오프라인 보상 받기', 'main') : ''}</div>
 <div class="row">${btn('sound', '게임 소리 · ' + (sound.enabled ? '켜짐' : '꺼짐'), 'alt') + btn('music', '배경 음악 · ' + (sound.enabled && sound.music ? '켜짐' : '꺼짐'), 'alt', !sound.enabled)}</div>
 ${btn('motion', '움직임 효과 · ' + (d.motion ? '켜짐' : '꺼짐'), 'alt full') + btn('vibrate', '진동 · ' + (d.vibrate ? '켜짐' : '꺼짐') + ('vibrate' in navigator ? '' : ' (기기 미지원)'), 'alt full', !('vibrate' in navigator)) + btn('open:help', '꽃밭 안내서', 'alt full') + btn('close', '농장으로', 'main full')}`
      case 'away':
        return `<div class="box center">${flower(16)}<p>자리를 비운 동안 꽃집에 모인 팁이에요.</p>${btn('collect', price(c.pending) + ' 받기', 'main', !c.pending)}</div>`
      default:
        return `<div class="box"><h3>오늘의 꽃밭</h3><p>밭 아래 물 주기와 수확 버튼으로 정원 전체를 한 번에 관리할 수 있어요. 손님을 누르면 주문에 더 필요한 꽃이 보여요. 오른쪽 버튼으로 그 주문에 쓸 꽃만 가꿀 수 있어요.</p><h3>1 · 씨앗부터 수확까지</h3><p>씨앗을 고르고 빈 밭의 +를 누르세요. 물방울을 눌러 물을 주면 자라요. 자라는 꽃을 여러 번 누르면 성장 시간이 줄고, 반짝이는 꽃을 누르면 수확해요. 한꺼번에 가꾸기에서 심을 수량을 정해 밭을 남기고 수확 예정 시간을 확인해요.</p><p>데이지는 항상 무료예요. 코인이 부족하면 도감의 재고 판매를 이용해 보세요.</p>
 <h3>2 · 이웃에게 꽃 배달하기</h3><p>손님의 주문에서 보유량과 필요한 수량을 확인하세요. 꽃다발은 작업대에서 묶어야 해요. 주문 종류를 고르면 농장에도 표시돼요. 꽃집을 확장하면 재고와 밭의 꽃을 빼고 필요한 만큼만 심을 수 있어요.</p>
 <h3>3 · 여섯 마을에 꽃길 놓기</h3><p>지역마다 주문 6건을 마치고 시설을 키우면 다음 지역이 열려요. 마지막 주문을 마치면 꽃 축제가 열려요!</p></div>${btn('close', '알겠어요', 'main full')}`
    }
  }
  return `<header><h2 id="title" tabindex="-1">${titles[v.page] || '안내'}</h2>${v.page !== 'locked' ? btn('close', '×', 'close', false, '닫기') : ''}</header><div class="sheet">${content()}</div>`
}

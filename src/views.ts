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
  neighborOrder,
  received,
  ownsGift,
  daily,
  extra,
  dailyProgress,
  eventInfo,
  growSeconds,
  sellPrice,
  type Need,
  type Game,
  type Order,
} from './engine.ts'
import { plan } from './planting.ts'
import { flower, icon, cropArt, soil } from './art.ts'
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
export type OrderKind = (typeof keys)[number] | number
export type View = {
  data: Profile
  c: Clock
  status: string
  page: string
  focus: number
  step?: number
}
const btn = (cmd: string, label: string, cl = '', disabled = false, title = '') =>
  `<button data-cmd="${cmd}" class="${cl}" ${disabled ? 'disabled' : ''} ${title ? 'aria-label="' + title + '"' : ''}>${label}</button>`
const price = (n: number, gem = false, compact = false) =>
  `<span class="price" aria-label="${gem ? '보석' : '코인'} ${n}개">${icon(gem ? 'gem' : 'coin')}${compact && n > 9999 ? Math.floor(n / 1000) / 10 + '만' : n.toLocaleString('ko-KR')}</span>`
const reward = (o: { coins: number; gems: number }) =>
  price(o.coins) + (o.gems ? ' ' + price(o.gems, true) : '')
const bar = (n: number, max: number) => `<progress value="${Math.min(n, max)}" max="${max}"></progress>`
const ready = (g: Game, n: Need[]) => n.every((x) => g.stock[x.id] >= x.count)
const needs = (g: Game, n: Need[]) =>
  `<div class="needs">${n.map((x) => btn((x.id < 15 ? 'select:' : 'recipe:') + x.id, `${flower(x.id)}<span>${itemName(x.id)}<b>${g.stock[x.id]} / ${x.count}</b></span>`, g.stock[x.id] >= x.count ? 'have' : 'lack')).join('')}</div>`
export function current(g: Game, c: Clock, key: OrderKind) {
  if (typeof key === 'number') return neighborOrder(g, key)
  return key === 'deliver' ? story(g) : key === 'daily' ? daily(g, c.day) : extra(g)
}
const kinds = { deliver: '이야기', daily: '오늘', extra: '단골' }
const delivery = (g: Game, pin: OrderKind) =>
  typeof pin === 'number' ? 'post:' + pin + ':' + received(g, pin) : pin
const orderLabel = (g: Game, pin: OrderKind) =>
  typeof pin === 'number'
    ? '이웃 ' + (received(g, pin) + 1) + '/' + neighbors[pin].letters.length
    : kinds[pin] + (pin === 'deliver' ? ' ' + (g.orders + 1) + '/36' : '')
const names = ['꽃집', '도감', '확장', '미션', '상점']
const navIcons = ['house', 'book', 'grow', 'task', 'cart']
const tabs = (group: string[], titles: string[], page: string) =>
  `<div class="tabs">${titles.map((t, i) => btn('open:' + group[i], t, page === group[i] ? 'chosen' : '')).join('')}</div>`
const here = (g: Game) => stages[g.stage].name
export function groups(g: Game, c: Clock) {
  const sets = [[], [], [], []] as number[][]
  g.plots.forEach((p, i) => sets[!p ? 2 : !p.ready ? 1 : p.ready <= c.now ? 0 : 3].push(i))
  return sets
}
export function plot(g: Game, c: Clock, i: number) {
  const p = g.plots[i]
  const name = i + 1 + '번 밭 '
  if (!p)
    return btn(
      'plot:' + i,
      soil + '<span class="plus">+</span>',
      'plot empty',
      false,
      name + itemName(g.selected) + ' 심기',
    )
  const left = p.ready - c.now,
    wet = p.ready > 0,
    ripe = wet && left <= 0
  const progress = wet ? Math.max(0, 1 - left / (growSeconds(g, p.crop) * 1000)) : -1
  const flag = ripe
    ? '<span class="glint">✦</span>'
    : !wet
      ? icon('drop')
      : `<small>${Math.ceil(left / 1000)}초</small>`
  return btn(
    'plot:' + i,
    soil + cropArt(p.crop, Math.min(1, progress)) + flag,
    'plot ' + (ripe ? 'ripe' : wet ? 'growing' : 'dry'),
    false,
    name + itemName(p.crop) + (ripe ? ' 수확' : wet ? ' 돌보기' : ' 물 주기'),
  )
}
export function home(v: View) {
  const { data: d, c } = v,
    g = d.game
  const alert = missions(g).some((m) => !g.claimed.includes(m.id) && m.count >= m.target)
  const ev = eventInfo(g, c.now)
  const eventText =
    ev.status === 'failed'
      ? '재도전'
      : ev.status === 'won'
        ? '보상 받기'
        : ev.status === 'active'
          ? ev.seconds + '초 · ' + ev.count + '/' + ev.target
          : '수확 도전'
  const hud = `<button class="brand" data-cmd="open:map"><strong>Bloom Haven</strong><span>${here(g)}  ›</span></button>
 <div class="balance">${btn('open:grow', price(g.coins, false, true), 'cash', false, '코인 ' + g.coins + '개 · 시설 확장') + btn('open:store', price(g.gems, true, true), 'cash', false, '보석 ' + g.gems + '개 · 상점')}</div>
 ${btn('open:settings', icon('gear'), 'gearBtn', false, '설정')}`
  const places =
    btn('open:orders', '', 'door', false, '꽃집 들어가기') +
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
  const sets = groups(g, c)
  const messages = [
    '흰 데이지를 눌러 첫 꽃을 수확해요',
    d.pin === 'deliver' ? '손님에게 데이지를 납품해요' : '꽃집의 이야기 주문을 확인해요',
    '빈 밭의 +를 눌러 씨앗을 심어요',
    '물방울이 보이는 밭에 물을 줘요',
    '자라는 꽃을 누르면 더 빨리 피어요',
  ]
  let tip =
    ev.status === 'active'
      ? itemName(ev.crop) + ' ' + ev.target + '송이 수확 도전'
      : v.status ||
        messages[d.guide] ||
        (sets[0].length
          ? '활짝 핀 꽃을 눌러 수확해요'
          : sets[1].length
            ? '물방울을 눌러 물을 주세요'
            : sets[3].length
              ? '자라는 꽃을 누르면 더 빨리 피어요'
              : '씨앗을 고른 뒤 빈 밭을 누르세요')
  if (d.guide === 0 && !sets[0].some((i) => g.plots[i]?.crop === 0))
    tip = '데이지를 심고 물을 줘서 수확해요'
  if (d.guide === 1 && !g.stock[0]) tip = '데이지 한 송이를 다시 수확해요'
  if (d.guide === 2 && !sets[2].length) tip = '꽃을 수확해서 빈 밭을 만들어요'
  if (d.guide === 3 && !sets[1].length) tip = '씨앗을 심고 물방울을 눌러 보세요'
  if (d.guide === 4 && !sets[3].length) tip = '활짝 핀 꽃을 한 번 더 수확해요'
  const guide = btn('open:help', tip + ' <b>?</b>', 'tips')
  const card = o
    ? `<div class="customer">
 ${btn('open:orders', portrait(o.avatar), 'face', false, o.customer + ' 주문 보기')}
 <button class="orderText" data-cmd="open:orders"><span>${orderLabel(g, pin)} · ${o.customer}</span>
 <b>${o.needs.map((n) => itemName(n.id) + ' ' + g.stock[n.id] + '/' + n.count).join(' · ')}</b></button>
 ${btn(ready(g, o.needs) ? delivery(g, pin) : 'open:orders', (ready(g, o.needs) ? '납품' : '주문 보기') + price(o.coins), ready(g, o.needs) ? 'main' : 'honey')}</div>`
    : pin === 'deliver' && g.orders === 36
      ? `<div class="customer">${btn('open:album', icon('book') + '이웃 엽서 ' + tally(g), 'albumLink') + btn('open:win', '축제 보기', 'main')}</div>`
      : `<div class="customer">${icon('star')}<b>${pin === 'daily' ? '오늘의 주문 완료' : here(g) + ' 주문 완료'}</b>${pin === 'daily' ? btn('open:orders', '다른 주문', 'main') : btn('open:grow', '다음 지역', 'main')}</div>`
  const seed = crops[g.selected]
  const deck = `<div class="deck">${btn('open:seeds', flower(g.selected) + `<span><small>씨앗 선택  ›</small><b>${seed.name}</b>${seed.cost ? price(seed.cost) : '무료'} · ${growSeconds(g, g.selected)}초</span>`, 'picker')}
 ${btn('open:craft', flower(15) + '꽃다발', 'kit')}
 ${btn('open:batch', icon('grow') + '한꺼번에', 'kit')}</div>`
  return { hud, places, nav, guide, work: card + deck }
}

function helper(g: Game, o: Order | null) {
  if (!g.shop || !o || ready(g, o.needs)) return ''
  const p = plan(g, o.needs)
  if (!p.seeds.length)
    return p.remaining
      ? '<p>밭이 가득 찼어요. 수확하면 필요한 꽃을 더 심을 수 있어요.</p>'
      : '<p>필요한 꽃은 이미 심었거나 수확했어요. 밭과 꽃다발 작업대를 확인하세요.</p>'
  const summary = [...new Set(p.seeds)]
    .map((i) => itemName(i) + ' ' + p.seeds.filter((id) => id === i).length)
    .join(' · ')
  return `<div class="assist"><small>${summary}${p.remaining ? ' · 다음에 ' + p.remaining + '송이 더 필요해요' : ''}</small>
 ${btn('plan', '주문에 맞춰 심기 ' + price(p.cost), 'alt full', p.cost > g.coins)}
 ${p.cost > g.coins ? '<small>코인이 부족해요. 낱개로 심거나 보관함에서 꽃을 팔아 보세요.</small>' : ''}</div>`
}

function orders(g: Game, v: View) {
  const active = v.data.pin
  const o = current(g, v.c, active)
  const status =
    typeof active === 'number'
      ? btn('route:' + active, '‹ ' + neighbors[active].title + ' · ' + orderLabel(g, active), 'link')
      : active === 'daily'
        ? '오늘 ' + dailyProgress(g, v.c.day) + '/3 · 한국 시간 자정 갱신'
        : active === 'extra'
          ? '단골 주문 ' + g.extras + '건 완료 · 횟수 제한 없음'
          : here(g) + ' · 이야기 주문 ' + g.orders + '/36 완료'
  const album =
    g.orders === 36 ? btn('open:album', '이웃 엽서', typeof active === 'number' ? 'chosen' : '') : ''
  return `${typeof active === 'number' ? '' : '<div class="inside">' + interior(g.shop, v.data.market.decor) + '</div>'}<div class="tabs">${keys.map((k) => btn('pin:' + k, kinds[k], active === k ? 'chosen' : '')).join('')}${album}</div>
 ${typeof active === 'number' ? status : '<p>' + status + '</p>'}${
   o
     ? `<div class="box"><div class="line"><div class="face">${portrait(o.avatar)}</div><div><small>${o.customer}</small><h3>${o.title}</h3></div></div>
 <p>“${o.line}”</p>${needs(g, o.needs)}
 <div class="line between"><b>보상 ${reward(o)}</b>${btn(delivery(g, active), '납품하기', 'main', !ready(g, o.needs))}</div>${helper(g, o)}</div><p>필요한 꽃을 누르면 씨앗을 고를 수 있어요. 꽃다발을 누르면 만드는 법이 나와요.</p>`
     : active === 'daily'
       ? '<p>오늘은 주문을 모두 마쳤어요. 내일 새 손님이 찾아와요.</p>'
       : g.orders === 36
         ? btn('open:win', '꽃 축제 다시 보기', 'main')
         : btn('open:grow', '다음 지역 열기', 'main')
 }
 <div class="row">${btn('open:craft', '꽃다발 만들기', 'alt') + btn('open:bag', '재고 판매', 'alt')}</div>`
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
    <div class="neighbors">${rows}</div>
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
    <div class="line"><div class="face">${portrait(id)}</div>${customers[id]} 드림</div>
    <details><summary>그날의 주문 다시 보기</summary>“${letter.line}”
      <small>${letter.needs.map((n) => itemName(n.id) + ' × ' + n.count).join(' · ')}</small>
    </details>
  </article>
  ${ownsGift(g, id) ? gift(g, id) : btn('visit:' + id, '다음 주문 · ' + route.letters[received(g, id)].title, 'main full')}
  <div class="row">${btn('route:' + id, '이야기 목록', 'alt') + btn('open:album', '이웃 엽서 ' + tally(g), 'honey')}</div>`
}

function workshop(g: Game, page: string, id: number) {
  const single = page === 'recipe'
  const list = bouquets
    .map((b, i) => {
      const n = 15 + i
      if (single && n !== id) return ''
      const open = b.stage <= g.stage
      return `<div class="box ${open ? '' : 'locked'}"><div class="line">${flower(n)}<div><h3>${b.name}</h3><small>보유 ${g.stock[n]}개 · 판매 ${price(sellPrice(g, n))}</small></div></div>${open ? needs(g, b.needs) + btn('craft:' + n, '꽃다발 묶기', 'main full', !ready(g, b.needs)) : '<p>' + stages[b.stage].name + '에서 열려요.</p>'}</div>`
    })
    .join('')
  return (
    btn('open:orders', '‹  주문 확인', 'link') +
    '<p>재료를 누르면 해당 씨앗을 선택해요. 제작하면 재료가 그만큼 줄어요.</p>' +
    list
  )
}
function inventory(g: Game, page: string) {
  const shelf = page === 'bag',
    seeds = page === 'seeds'
  const count = [...g.harvested, ...g.crafted]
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
                ? `<small>보유 ${g.stock[id]}개</small><strong>판매 ${price(sellPrice(g, id))}</strong>`
                : `<small>${priceTag}</small><small>${seeds ? '보유 ' + g.stock[id] : '누적 ' + count[id]}</small>`
          }${crops[id]?.rare ? '<em>희귀</em>' : ''}`,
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
    `<p>${shelf ? '품목을 누르면 보유한 재고를 한 개씩 판매해요.' : seeds ? '씨앗값은 밭에 심을 때마다 한 번씩 들어요.' : '수집 ' + count.filter(Boolean).length + '/23 · 꽃은 수확하고 꽃다발은 만들면 색이 채워져요.'}</p>` +
    (page === 'book' && g.orders === 36 ? albumLink(g) : '') +
    (rows
      ? '<div class="inventory">' + rows + '</div>'
      : '<div class="box">아직 팔 꽃이 없어요. 밭에서 꽃을 수확해 보세요.</div>')
  )
}
function facilities(g: Game, v: View) {
  const opts = upgrades(g),
    next = opts[3]
  const area = (i: number) =>
    `<div class="box ${i === g.stage ? 'highlight' : ''}"><h3>${i + 1}. ${stages[i].name} ${g.stage > i ? '✓' : g.stage === i ? '· 현재' : ''}</h3><p>${stages[i].description}</p><div class="line mini">${crops.map((c, id) => (c.stage === i ? flower(id) : '')).join('')}</div>${bar(Math.max(0, g.orders - i * 6), 6)}</div>`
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
function taskView(g: Game, v: View) {
  const e = eventInfo(g, v.c.now)
  const state = { idle: '도전 준비', failed: '시간이 다 됐어요', won: '도전 성공!', active: '수확 중' }[
    e.status
  ]
  const active = e.status === 'active',
    won = e.status === 'won'
  const top = tabs(['mission', 'event'], ['미션', '수확 도전'], v.page)
  if (v.page === 'event')
    return (
      top +
      `<div class="box center"><h2>${state}</h2>${flower(e.crop)}
 <h3>${itemName(e.crop)} ${e.count} / ${e.target}송이</h3>${bar(e.count, e.target)}
 <p>${active ? '남은 시간 ' + e.seconds + '초' : won ? '보상을 받아 다음 도전을 열어요.' : (e.status === 'failed' ? '다시 해도 꽃은 그대로 남아요. ' : '') + e.seconds + '초 안에 목표만큼 수확해요. 도중에 나가도 시간은 흘러요.'}</p>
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
  orders: '작은 꽃집',
  album: '축제 후 · 이웃 엽서',
  route: '이웃 이야기',
  note: '감사 엽서',
  book: '꽃 도감',
  bag: '보관함',
  seeds: '씨앗 고르기',
  grow: '마을 키우기',
  map: '마을 지도',
  mission: '미션',
  event: '수확 도전',
  store: '상점',
  mock: '상점',
  settings: '설정',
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
      case 'album':
      case 'route':
      case 'note':
        if (g.orders !== 36) return orders(g, v)
        if (v.page === 'album' || !neighbors[v.focus]) return album(g, d.pin)
        return v.page === 'note' && v.step !== undefined
          ? notePage(g, v.focus, v.step)
          : routePage(g, v.focus)
      case 'orders':
        return orders(g, v)
      case 'recipe':
      case 'craft':
        return workshop(g, v.page, v.focus)
      case 'seeds':
      case 'book':
      case 'bag':
        return inventory(g, v.page)
      case 'grow':
      case 'map':
        return facilities(g, v)
      case 'event':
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
        const [ripe, dry, empty] = groups(g, c)
        const count = empty.length
        return `<p>원하는 동작을 골라요. 자라는 꽃은 밭에서 하나씩 눌러 더 빨리 키울 수 있어요.</p>
   ${btn('many:0', '활짝 핀 꽃 수확 · ' + ripe.length + '송이', 'main full', !ripe.length)}
   ${btn('many:1', '물 주기 · ' + dry.length + '칸', 'main full', !dry.length)}
   ${btn('many:2', itemName(g.selected) + ' 심기 · 빈 밭 ' + count + '칸 ' + price(count * crops[g.selected].cost), 'honey full', !count || count * crops[g.selected].cost > g.coins)}${btn('open:seeds', '씨앗 바꾸기', 'link')}${helper(g, current(g, c, d.pin))}`
      }
      case 'unlock':
        return `<div class="center"><h2>${here(g)}에 도착했어요!</h2><p>${stages[g.stage].description}</p><div class="line mini">${crops.map((x, i) => (x.stage === g.stage ? flower(i) : '')).join('')}</div><p>${crops
          .filter((x) => x.stage === g.stage)
          .map((x) => x.name)
          .join(' · ')}</p>${btn('open:seeds', '새 씨앗 보기', 'main')}</div>`
      case 'win':
        return `<div class="center"><div class="inside">${interior(g.shop, d.market.decor)}</div><h2>여섯 마을이 꽃으로 이어졌어요!</h2><p>첫 데이지를 받았던 유나가 축제에 빵을 보내왔어요. 당신의 꽃집은 이제 여덟 이웃이 함께 가꾸는 정원이에요.</p><div class="box">이야기 주문 36 / 36 · 수확 ${g.harvested.reduce((a, b) => a + b)}송이<br>도감 ${[...g.harvested, ...g.crafted].filter(Boolean).length}/23 · 미션 보상 ${g.claimed.length}/50</div><p>축제가 끝난 뒤, 여덟 이웃에게서 새 주문이 왔어요.</p>${albumLink(g)}${btn('open:mission', '남은 미션', 'alt') + btn('pin:extra', '단골 맞이하기', 'main')}</div>`
      case 'settings':
        return `<div class="box"><h3>${v.status || '이 브라우저에 자동 저장 중'}</h3><p>${here(g)} · 주문 ${g.orders}/36 · 저장 버전 1</p>
 ${c.warning ? '<p>시계가 크게 바뀌어 시간 보상을 잠시 멈췄어요. 기기의 날짜와 시간을 확인해 주세요. 재배는 계속할 수 있어요.</p>' : ''}
 <p>오프라인 3분마다 1코인, 최대 80개. 20초 플레이하면 적립 한도가 다시 차요. 이틀이 넘으면 꽃만 자라요. 날짜를 연달아 바꾸면 일일 주문과 광고 한도 갱신이 늦어질 수 있어요.</p>
 ${c.pending ? btn('open:away', '오프라인 보상 받기', 'main') : ''}</div>
 <div class="row">${btn('sound', '게임 소리 · ' + (sound.enabled ? '켜짐' : '꺼짐'), 'alt') + btn('music', '배경 음악 · ' + (sound.enabled && sound.music ? '켜짐' : '꺼짐'), 'alt', !sound.enabled)}</div>
 ${btn('motion', '움직임 효과 · ' + (d.motion ? '켜짐' : '꺼짐'), 'alt full') + btn('vibrate', '진동 · ' + (d.vibrate ? '켜짐' : '꺼짐') + ('vibrate' in navigator ? '' : ' (기기 미지원)'), 'alt full', !('vibrate' in navigator)) + btn('open:help', '꽃밭 안내서', 'alt full') + btn('close', '농장으로', 'main full')}`
      case 'away':
        return `<div class="box center">${flower(16)}<p>자리를 비운 동안 꽃집에 모인 팁이에요.</p>${btn('collect', price(c.pending) + ' 받기', 'main', !c.pending)}</div>`
      default:
        return `<div class="box"><h3>1 · 씨앗부터 수확까지</h3><p>씨앗을 고르고 빈 밭의 +를 누르세요. 물방울을 눌러 물을 주면 자라요. 자라는 꽃을 여러 번 누르면 성장 시간이 줄고, 반짝이는 꽃을 누르면 수확해요.</p><p>데이지는 항상 무료예요. 코인이 부족하면 도감의 재고 판매를 이용해 보세요.</p>
 <h3>2 · 이웃에게 꽃 배달하기</h3><p>손님의 주문에서 보유량과 필요한 수량을 확인하세요. 꽃다발은 작업대에서 묶어야 해요. 주문 종류를 고르면 농장에도 표시돼요. 꽃집을 확장하면 재고와 밭의 꽃을 빼고 필요한 만큼만 심을 수 있어요.</p>
 <h3>3 · 여섯 마을에 꽃길 놓기</h3><p>지역마다 주문 6건을 마치고 시설을 키우면 다음 지역이 열려요. 마지막 주문을 마치면 꽃 축제가 열려요!</p></div>${btn('close', '알겠어요', 'main full')}`
    }
  }
  return `<header><h2 id="title">${titles[v.page] || '안내'}</h2>${v.page !== 'locked' ? btn('close', '×', 'close', false, '닫기') : ''}</header><div class="sheet">${content()}</div>`
}

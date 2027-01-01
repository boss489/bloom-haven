import { btn } from './button.ts'
import { flower } from './art.ts'
import { crops, itemName, stages, type Game } from './engine.ts'
import { basketQuote, exchangeDone, exchanges, ownsWindmill, windmillName } from './exchange.ts'

// Each village fills its own pane, regardless of delivery order.
export function windmill(g: Game) {
  const panes = exchanges.map(({ color }, id) => {
    const filled = exchangeDone(g, id)
    return `<g transform="rotate(${id * 60})">
      <path d="M0 0L-9 -19L0 -31L10 -25L9 -15Z" fill="${filled ? color : '#ede7d7'}"
        stroke="${filled ? '#70422f' : '#ad9c80'}" ${filled ? '' : 'stroke-dasharray="3 3"'}/>
      <path d="M0 -3L0 -29L8 -24Z" fill="#fff" opacity=".48" stroke="none"/>
      <path d="M-5 -19L-1 -25" stroke="white" stroke-width="3"/>
    </g>`
  }).join('')
  return `<svg class="keepsake windmill" viewBox="0 0 100 88" aria-hidden="true" stroke="#70422f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="50" cy="80" rx="40" ry="6" fill="#37482d" opacity=".24" stroke="none"/>
    <path d="M34 76L41 34H59L66 76Z" fill="#ffedb3"/>
    <path d="M38 57H62L65 74H35Z" fill="#e3a658" stroke="none"/>
    <path d="M44 76V66A6 6 0 0 1 56 66V76" fill="#429693"/>
    <path d="M36 74Q16 74 14 57Q31 56 36 74M64 74Q72 53 86 57Q81 73 64 74" fill="#8dc96a" stroke="#35715b"/>
    <rect x="21" y="74" width="58" height="7" rx="3.5" fill="#ffbf53"/>
    <g transform="translate(50 34)">
      <g class="${ownsWindmill(g) ? 'turning' : ''}">${panes}</g>
      <circle r="9" fill="#ffbe42"/><path d="M0 -6L2 -2L6 0L2 2L0 6L-2 2L-6 0L-2 -2Z" fill="#fffad0" stroke="none"/>
    </g></svg>`
}

function museum(g: Game) {
  const owned = ownsWindmill(g)
  const placed = g.keepsake === 'windmill'
  const action = g.keepsake === undefined
    ? btn('display:windmill', '정원 선반에 놓기', 'main')
    : btn('open:gifts', placed ? '전시 중 · 선반 보기' : '선반에서 바꿔 놓기', 'alt')
  return `<section class="box line museum">${windmill(g)}
    <div><small>장터 박물관 · 배지 ${g.exchanges?.length ?? 0}/${exchanges.length}</small>
    <h3>${windmillName}${owned ? ' 획득' : ''}</h3>
    ${owned ? action : '<small>배지 하나에 날개 하나씩 물들어요. 다 모으면 정원에 놓을 수 있어요.</small>'}</div></section>`
}

function medal(id: number) {
  const color = exchanges[id].color
  return `<svg class="basketMedal" viewBox="0 0 76 76" aria-hidden="true">
    <path d="M22 49L14 72L29 67L37 76L40 51L47 76L56 66L67 70L58 47" fill="${color}" stroke="#a66a47" stroke-width="2"/>
    <circle cx="38" cy="33" r="30" fill="#fff4d0" stroke="#b78c68" stroke-width="2"/>
    <circle cx="38" cy="33" r="25" fill="${color}" stroke="#fffdf3" stroke-width="2"/>
    <path d="M25 36Q38 11 51 36" fill="none" stroke="#805b43" stroke-width="3"/>
    <path d="M19 33H57L53 48Q38 55 23 48Z" fill="#f9bd70" stroke="#805b43" stroke-width="2"/>
    <path d="M24 39H52M25 44H51M30 35L32 49M38 35V51M46 35L44 49" stroke="#b8783a" fill="none" stroke-width="1.5"/>
    <g fill="#fff9e7"><circle cx="29" cy="27" r="6"/><circle cx="39" cy="19" r="7"/><circle cx="49" cy="26" r="6"/></g>
    <g fill="#ea9c35"><circle cx="29" cy="27" r="2.4"/><circle cx="39" cy="19" r="2.4"/><circle cx="49" cy="26" r="2.4"/></g>
  </svg>`
}

export const exchangeLink = (g: Game) => btn('open:exchange',
  '마을 꽃바구니 장터 · 배지 ' + (g.exchanges?.length ?? 0) + '/' + exchanges.length + ' ›', 'alt full')

export function exchangePage(g: Game, selected: number | undefined, draft: number[], protectedStock: number[]) {
  const id = selected
  if (id === undefined || id > g.stage || !exchanges[id]) return `${museum(g)}
    <p>직접 기른 꽃으로 마을마다 배지 하나를 받아요. 선택한 주문에 쓸 꽃은 남겨 둬요.</p>
    <div class="exchangeCards">${exchanges.map((b, i) => {
      const done = exchangeDone(g, i), locked = i > g.stage
      return `<section class="box exchangeCard ${locked ? 'locked' : ''}">${medal(i)}<h3>${b.name}</h3>
        <small>${stages[i].name} · ${b.total}송이 · ${b.kinds}종</small>
        ${done ? '<strong>✓ 배지 획득</strong>' : ''}
        ${btn('exchangePick:' + i, locked ? '마을 잠김' : done ? '납품한 꽃 보기' : '바구니 꾸리기', 'alt full', locked)}</section>`
    }).join('')}</div>${btn('open:orders', '주문으로 돌아가기', 'link full')}`
  const b = exchanges[id]
  const done = exchangeDone(g, id)
  const flowers = done?.flowers ?? draft
  const quote = basketQuote(g, id, flowers, protectedStock)!
  const slots = Array.from({ length: b.total }, (_, i) => {
    const crop = flowers[i]
    return crop === undefined ? '<span class="basketSlot empty">+</span>'
      : done ? `<span class="basketSlot">${flower(crop)}</span>`
      : btn('exchangeRemove:' + i, flower(crop), 'basketSlot', false, (i + 1) + '번 ' + itemName(crop) + ' 빼기')
  }).join('')
  const metric = (label: string, value: number, goal: number) =>
    `<span class="${value === goal ? 'match' : value > goal ? 'miss' : ''}">${label}<b>${value}/${goal}</b></span>`
  const rows = crops.map((c, crop) => {
    if (c.stage > id) return ''
    const n = flowers.filter(f => f === crop).length
    const spare = Math.max(0, g.stock[crop] - (protectedStock[crop] ?? 0))
    return `<div class="basketCrop ${n > spare ? 'short' : ''}">
      ${btn('select:' + crop, flower(crop) + '<span>' + itemName(crop) + '<small>' + (c.stage === id ? '이 마을 · ' : '') + '교환 가능 ' + spare + '</small></span>', 'basketSeed', false, itemName(crop) + ' 밭에 심기')}
      ${btn('exchangeAdd:' + crop, '＋ ' + n, 'basketAdd', flowers.length >= b.total || n >= b.max, itemName(crop) + ' 한 송이 넣기')}</div>`
  }).join('')
  return `${btn('open:exchange', '‹ 꽃바구니 장터', 'link')}
    ${done && ownsWindmill(g) ? museum(g) : ''}<div class="box exchangeBoard">
    <div class="line">${medal(id)}<div><h3>${b.name}</h3><small>${done ? '받은 마을 배지' : '같은 꽃은 최대 ' + b.max + '송이까지'}</small></div></div>
    <div class="basketSlots">${slots}</div>
    <div class="basketMetrics" role="status">${metric('전체 송이', quote.total, b.total)}${metric('꽃 종류', quote.kinds, b.kinds)}${metric('이 마을 꽃', quote.local, b.local)}</div>
    ${done ? '<p>이 조합으로 배지를 받았어요. 납품 기록은 계속 남아요.</p>' : `
      <small>위의 꽃을 눌러 빼요. 재고가 없어도 미리 고를 수 있어요.</small>
      <p class="basketStatus" role="status">${quote.shortage.length ? '더 필요한 꽃 · ' + quote.shortage.map(n => itemName(n.id) + ' ' + n.count).join(' · ') : quote.full ? '모든 조건 달성!' : '세 조건을 맞춰 주세요.'}</p>
      ${btn('exchangeDeliver', '납품하고 배지 받기 · ' + quote.coins + '코인', 'main full', !quote.ready)}
      ${btn('exchangeClear', '선택 모두 비우기', 'link full', !flowers.length)}`}
    </div>
    ${done ? '' : '<p>꽃 이름을 누르면 밭에서 재배할 수 있어요. ＋ 버튼으로 바구니에 한 송이씩 담아요. 주문용 재고는 제외해요.</p><div class="basketCrops">' + rows + '</div>'}`
}

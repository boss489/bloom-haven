import { icon } from './art.ts'
import { btn } from './button.ts'
import { customers, decorationName, discovered, ownsGift, received, type Game } from './engine.ts'
import { exchanges, ownsWindmill, windmillName } from './exchange.ts'
import { windmill } from './exchangeView.ts'
import { neighbors } from './letters.ts'
import { keepsake, postcard } from './postcards.ts'
import { variants } from './research.ts'
import { plate, specimenIcon } from './specimens.ts'

export const onShelf = (g: Game) =>
  g.potted !== undefined || !!g.framed || g.keepsake !== undefined
export function shelfEntry(g: Game) {
  if (g.keepsake === 'windmill' || (!onShelf(g) && ownsWindmill(g))) return 'open:gifts'
  if (g.research?.album.length || !g.letters?.some(Boolean)) return 'open:pots'
  return g.keepsake !== undefined ? 'open:gifts' : 'open:frames'
}

const names = (g: Game) => [
  g.potted === undefined ? '' : variants[g.potted].name,
  g.framed ? neighbors[g.framed.id].letters[g.framed.step].title : '',
  g.keepsake === undefined ? '' : decorationName(g.keepsake),
]

// One composition for the garden and its enlarged preview. Keep the card
// behind the pots, lifting it up when anything stands in front of it.
export function shelfArt(g: Game) {
  const card = g.framed
  const front = (g.potted === undefined ? '' : plate(g.potted, true)) +
    (g.keepsake === undefined ? '' : g.keepsake === 'windmill' ? windmill(g) : keepsake(g.keepsake))
  return `<div class="shelfArt" role="img" aria-label="${names(g).filter(Boolean).join(' · ') || '빈 선반'}">
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <ellipse cx="80" cy="112" rx="76" ry="7" fill="#314c38" opacity=".32"/>
      <g stroke="#713d2a" stroke-width="2.5" stroke-linejoin="round">
        ${card ? '<path d="M34 42H43V99H34ZM117 42H126V99H117Z" fill="#b97845"/>' : ''}
        <path d="M18 100H35V114H18ZM125 100H142V114H125Z" fill="#a55a34"/>
        <rect x="4" y="94" width="152" height="13" rx="5" fill="#cc7240"/>
        <path d="M13 87H147L156 96Q157 99 151 99H9Q3 99 4 96Z" fill="#ffc975"/>
      </g>
      <path d="M21 90H52M65 90H99M108 90H139" stroke="#ffebad" stroke-width="3" stroke-linecap="round"/>
      <path d="M80 98L86 103L80 108L74 103Z" fill="#ffeb94"/>
    </svg>
    ${card ? postcard(card.id, card.step) : ''}
    ${front ? '<div class="shelfFront">' + front + '</div>' : ''}
  </div>`
}

function choice(cmd: string, art: string, label: string, owned: boolean, selected: boolean) {
  return `<button data-cmd="${cmd}" aria-pressed="${selected}" ${owned ? '' : 'disabled'}
    aria-label="${label}${owned ? '' : ' · 미수집'}">${art}<span>${label}</span></button>`
}

export function shelfNeighbor(g: Game, focus: number, delta: number) {
  const routes = neighbors.map((_, id) => id).filter((id) => received(g, id))
  const at = Math.max(0, routes.indexOf(focus))
  return routes[(at + delta + routes.length) % routes.length] ?? 0
}

// Render at most three postcard illustrations per page, even with a full album.
function cards(g: Game, focus: number) {
  const id = shelfNeighbor(g, focus, 0)
  const turn = (delta: number) => btn('browse:' + delta, delta < 0 ? '‹' : '›', 'alt',
    shelfNeighbor(g, id, delta) === id, delta < 0 ? '이전 이웃' : '다음 이웃')
  const items = neighbors[id].letters.map((_, step) => {
    const owned = step < received(g, id)
    return choice('frame:' + id + ':' + step, owned ? postcard(id, step) : icon('lock'),
      ['아침', '노을', '달빛'][step], owned, g.framed?.id === id && g.framed.step === step)
  }).join('')
  return `<div class="line between shelfTurn">${turn(-1)}<b>${customers[id]} · ${received(g, id)}/3</b>${turn(1)}</div>
    <div class="shelfChoices">${items}</div>`
}

export function shelfPage(g: Game, page: string, focus: number) {
  const tabs = ['pots', 'frames', 'gifts']
  const index = tabs.indexOf(page)
  const earned = ownsWindmill(g)
  const counts = [g.research?.album.length ?? 0, (g.letters ?? []).reduce((a, b) => a + b, 0),
    neighbors.filter((_, id) => ownsGift(g, id)).length + Number(earned)]
  const labels = ['화분', '엽서', '장식']
  const total = [variants.length, neighbors.length * 3, neighbors.length + 1]
  const selected = names(g)[index]
  const source = index === 0 ? btn('open:lab', '연구 화단 ›', 'link')
    : g.orders === 36 ? btn('open:album', '이웃 엽서 ›', 'link') : ''
  let choices = ''
  if (!counts[index]) {
    const hint = ['연구 화단에서 새 품종을 발견하면 화분을 놓을 수 있어요.',
      '축제가 끝나고 이웃에게 꽃을 보내면 엽서를 받아요.',
      '한 이웃에게서 엽서 세 장을 모으면 장식을 받아요. 장터 배지 여섯 개를 모으면 ' + windmillName + '도 받아요.'][index]
    choices = '<p class="box">' + hint + '</p>'
  } else if (index === 0) {
    choices = '<div class="shelfChoices">' + variants.map((v, id) => {
      const owned = discovered(g, id)
      return choice('pot:' + id, owned ? specimenIcon(id) : plate(id, false), v.name, owned, g.potted === id)
    }).join('') + '</div>'
  } else if (index === 1) choices = cards(g, focus)
  else {
    choices = '<div class="shelfChoices shelfGifts">' +
      choice('display:windmill', windmill(g), windmillName, earned, g.keepsake === 'windmill') +
      neighbors.map((n, id) =>
        choice('display:' + id, keepsake(id), n.gift, ownsGift(g, id), g.keepsake === id)
      ).join('') + '</div>'
  }
  const off = ['pot:off', 'frame:off', 'display:off'][index]
  return `<div class="shelfEditor">
    <div class="shelfPreview" data-sky="${g.framed?.step ?? 0}">${shelfArt(g)}
      ${onShelf(g) ? '' : '<b>세 자리를 채워 보세요</b>'}</div>
    <div class="shelfOptions"><div class="tabs">${tabs.map((tab, i) => btn('open:' + tab,
      labels[i] + ' ' + counts[i] + '/' + total[i], tab === page ? 'chosen' : '')).join('')}</div>
    <div class="line between shelfInfo"><b role="status">${selected || '빈 ' + labels[index] + ' 자리'}</b>
      ${btn(off, '보관', 'alt', !selected, labels[index] + ' 보관')}</div>
    ${choices}
    ${index === 2 && !earned ? btn('open:exchange', '장터 배지 모으기 · ' + (g.exchanges?.length ?? 0) + '/' + exchanges.length + ' ›', 'link full') : ''}</div>
    <div class="line between shelfFooter">${source}${btn('close:shelf', '정원 보기', 'main')}</div>
  </div>`
}

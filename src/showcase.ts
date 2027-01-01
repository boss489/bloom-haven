import { blossom, flower } from './art.ts'
import { portrait } from './atelier.ts'
import { btn } from './button.ts'
import { customers, itemName, type Game } from './engine.ts'
import {
  briefs,
  emptyDraft,
  judge,
  record,
  stems,
  varieties,
  type Draft,
  type Exhibit,
} from './exhibition.ts'

const stallColors = [
  '#e57258',
  '#388ba0',
  '#9064af',
  '#e98c32',
  '#bd5a3a',
  '#2c8e7b',
  '#cf5681',
  '#6059ac',
]
const toGallery = 'open:gallery'
export const shownCount = (g: Game) => (g.exhibits ?? []).filter((entry) => entry.shown).length
export function exhibitionLink(g: Game, compact = false) {
  if (g.orders !== 36) return ''
  return btn(
    toGallery,
    '꽃시장 전시회 ' + shownCount(g) + '/' + briefs.length + ' ›',
    compact ? 'honey stallLink' : 'honey full',
  )
}

// The five touch targets and every miniature use the same coordinates and order.
const positions = [
  [32, 76],
  [90, 48],
  [150, 34],
  [210, 48],
  [268, 76],
]

function bouquet(id: number, draft: Draft) {
  const ink = stallColors[id]
  const placed = draft.flatMap((crop, i) => {
    if (crop === null) return []
    const [x, y] = positions[i]
    const angle = (i - 2) * 16
    return [
      {
        stem: `<path d="M${x} ${y} Q${x * 0.6 + 60} ${y + 34} 150 125" stroke="#487e48" stroke-width="4" fill="none"/>
        <g transform="translate(${x} ${y}) rotate(${angle})">
          <path fill="#518c51" d="M0 36Q-32 38-32 11Q-8 12 0 36M0 36Q5 6 27 9Q25 30 0 36"/>
          <path fill="#99c95a" d="M0 36Q-32 38-32 11ZM0 36Q5 6 27 9Z"/></g>`,
        head: `<g transform="translate(${x} ${y}) rotate(${angle}) scale(1.23)">${blossom(crop)}</g>`,
      },
    ]
  })
  return `<svg class="marketArt" aria-hidden="true" viewBox="0 0 300 156" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="150" cy="145" rx="63" ry="6" fill="#864f2b" opacity=".17"/>
    <path d="M43 89L83 51L119 62L147 25L192 62L213 48L256 89L167 132H132Z" fill="#fffae6" stroke="#e5b270" stroke-width="2"/>
    ${placed.map((p) => p.stem).join('')}
    <path d="M53 93L140 112L239 90L167 130L176 144H124L132 130Z" fill="#f1b567" stroke="#bf7748" stroke-width="2"/>
    <path d="M57 93L163 112L127 142L133 129Z" fill="#ffe6ac"/>
    <path d="M237 90L153 124L169 141L165 129Z" fill="#ffd188"/>
    <path d="M67 96L129 126M225 96L171 122" stroke="white" stroke-dasharray="3 4" stroke-width="2"/>
    ${placed.map((p) => p.head).join('')}
    <path d="M149 124C103 85 103 143 144 128L119 146L131 143L134 150L150 129L168 149L171 141L184 145L156 127C195 144 199 85 149 124Z" fill="${ink}" stroke="#804839" stroke-width="1.6"/>
    <path d="M121 116Q126 112 138 120M179 116Q174 112 162 120" stroke="#fff" stroke-width="2.5" opacity=".65" fill="none"/>
    <circle cx="150" cy="125" r="7" fill="#ffd261" stroke="#ab5e33" stroke-width="2"/>
    <circle cx="148" cy="123" r="2.5" fill="#fffbd5"/>
  </svg>`
}

function ribbons(n: number) {
  const pin = `<svg viewBox="0 0 24 28" aria-hidden="true">
    <path d="M7 13L3 27L9 24L12 27L16 14M17 13L21 27L16 24L14 27L10 14" fill="#cd5d54"/>
    <circle cx="12" cy="11" r="10" fill="#ffce58" stroke="#c67a33" stroke-width="1.5"/>
    <path d="M12 3L14 8L20 9L16 13L17 18L12 15L7 18L8 13L4 9L10 8Z" fill="#fff8d7"/></svg>`
  return `<span class="ribbons" role="img" aria-label="리본 ${n}개">${pin.repeat(n)}<span>${pin.repeat(3 - n)}</span></span>`
}

// Frame the eight first qualifying bouquets, in the same order as the stalls.
function souvenir(photo: number[][]) {
  const streamers = Array.from({ length: 20 }, (_, i) => {
    const x = 9 + 18 * i
    const y = 7 + Math.sin(((i + 0.5) * Math.PI) / 10) ** 2 * 21
    return `<path d="M${x} ${y}v7" stroke="#805746" stroke-width="2"/>
      <circle cx="${x}" cy="${y + 8}" r="8" fill="#ffe59e" opacity=".23"/>
      <circle cx="${x}" cy="${y + 8}" r="4" fill="${i % 3 ? '#ffef94' : '#ffb5a3'}"/>`
  }).join('')
  const rows = [0, 1]
    .map((row) => {
      const people = photo
        .slice(row * 4, row * 4 + 4)
        .map((draft, i) => {
          const id = row * 4 + i
          return `<g transform="translate(${45 + 90 * i} 0)">
        <g transform="translate(-37 0) scale(.925)">${portrait(id, false)}</g>
        <g transform="translate(-44 56) scale(.294)">${bouquet(id, draft)}</g></g>`
        })
        .join('')
      return `<g transform="translate(0 ${48 + row * 124})">
      <path d="M0 58H360V115H0Z" fill="#915143"/>
      <path d="M0 77H360V108H0Z" fill="#d98c56"/>
      <path d="M0 80H360M0 108H360" stroke="#ffd982" stroke-width="4"/>${people}</g>`
    })
    .join('')
  const garland = [...new Set(photo.flat())]
    .map(
      (crop, i) =>
        `<g transform="translate(${12 + i * 24} ${318 + 7 * (i % 2)}) scale(.69)">${blossom(crop)}</g>`,
    )
    .join('')
  return `<article class="print">
    <svg class="photo fair" viewBox="0 0 360 344" role="img" aria-label="꽃다발을 앞에 놓고 여덟 이웃이 함께 찍은 기념사진" stroke-linejoin="round">
      <rect width="360" height="344" fill="#574977"/>
      <path d="M0 73Q82 32 188 81T360 48V191H0Z" fill="#af7997"/>
      <path d="M0 7Q90 46 180 7Q270 46 360 7" fill="none" stroke="#372f5a" stroke-width="3"/>
      ${streamers}${rows}
      <path d="M0 310Q90 298 160 309T360 303V344H0Z" fill="#467456"/>${garland}
    </svg>
    <h2>여덟 이웃과 열다섯 꽃</h2>
    <p>전시대 여덟 곳에 꽃 15종이 처음으로 다 모인 날이에요. 꽃다발을 바꿔도 이 사진은 남아요.</p>
    </article>${btn(toGallery, '전시회로 돌아가기', 'main full')}`
}

function gallery(g: Game) {
  const count = shownCount(g)
  const total = (g.exhibits ?? []).reduce((sum, entry) => sum + record(entry), 0)
  const used = varieties(g.exhibits ?? [])
  const missing = stems.flatMap((_, i) => (used.has(i) ? [] : [i]))
  const hunting = !g.fairPhoto && count === briefs.length
  const stalls = briefs
    .map((b, id) => {
      const entry = g.exhibits?.find((e) => e.id === id)
      const draft = entry?.draft.some((x) => x !== null)
      const extra = hunting ? b.tray.filter((crop) => !used.has(crop)) : []
      const label = entry?.shown
        ? ribbons(record(entry))
        : draft
          ? '이어서 꾸미기'
          : b.hue + ' ' + b.count + '송이 · ' + b.budget + '잎'
      const preview = entry?.shown
        ? bouquet(id, entry.shown)
        : `<span class="stallGuest">${flower(b.tray[0])}${portrait(id)}${flower(b.tray[1])}</span>`
      return btn(
        (entry?.shown ? 'viewwork:' : 'design:') + id,
        `<span class="stall" style="--awning:${stallColors[id]}">${preview}</span>
      <b>${b.title}</b><small>${label}</small>
      ${extra.length ? '<small class="missing">' + extra.map(itemName).join(' · ') + '</small>' : ''}`,
        'displayCard',
        false,
        b.title +
          ' · ' +
          customers[id] +
          (entry?.shown
            ? ' · 최고 리본 ' + record(entry) + '개 ' + extra.map(itemName).join(' ')
            : ' · ' + label),
      )
    })
    .join('')
  const title =
    total === briefs.length * 3
      ? '모든 전시대에 금빛 리본이 가득해요!'
      : count === briefs.length
        ? '여덟 이웃의 전시대가 다 찼어요!'
        : '이웃의 전시대를 골라 다섯 송이를 꽂아 보세요.'
  return `<div class="line between">${btn('open:craft', '‹ 작업대', 'link')}
    <b>전시 ${count}/${briefs.length} · 최고 리본 ${total}/${briefs.length * 3}</b></div>
    <p class="marketIntro">${title}${count === briefs.length ? '' : '<br>시장에서 꽃을 빌려요. 재고와 코인은 그대로예요.'}</p>
    ${
      g.fairPhoto
        ? btn('open:fairPhoto', '꽃 15종을 모은 날 · 기념사진 보기 ›', 'honey full')
        : `<p class="photoGoal">기념사진 · 여덟 작품에 꽃 15종을 모두 담아 보세요. (${used.size}/15)
      ${hunting ? '<br>아직 없는 꽃 · ' + missing.map(itemName).join(', ') : ''}</p>`
    }
    <div class="stalls">${stalls}</div>
    <p>기한 없이 몇 번이든 무료로 바꿀 수 있어요. 마지막에 낸 작품을 전시해요. 최고 점수가 같으면 먼저 낸 작품이 최고작으로 남아요.</p>`
}

function photoHint(g: Game, id: number, draft: Draft, eligible: boolean) {
  if (g.fairPhoto) return ''
  const others = (g.exhibits ?? []).filter((e) => e.id !== id && e.shown)
  if (others.length !== briefs.length - 1) return ''
  const together = varieties(others)
  for (const crop of draft) if (crop !== null) together.add(crop)
  const missing = stems.flatMap((_, i) => (together.has(i) ? [] : [itemName(i)]))
  const hint = missing.length
    ? '빠진 꽃 ' + missing.join(', ')
    : eligible
      ? '기념사진 완성!'
      : '전시 조건을 맞춰 주세요.'
  return `<p class="photoGoal">이대로 전시하면 ${together.size}/15종 · ${hint}</p>`
}

function editor(g: Game, id: number, entry?: Exhibit, slot?: number) {
  const b = briefs[id]
  const draft = entry?.draft ?? emptyDraft()
  const target = slot ?? draft.indexOf(null)
  const j = judge(b, draft)
  const full = j.size === 5
  const holes = positions
    .map(([x, y], i) => {
      const crop = draft[i]
      const description =
        crop === null
          ? '빈자리'
          : itemName(crop) + ' ' + stems[crop].hue + ' ' + stems[crop].leaves + '잎'
      return `<button data-cmd="slot:${i}" class="stemSlot ${crop === null ? 'vacant' : ''}"
      style="left:${(x * 100) / 300}%;top:${(y * 100) / 156}%" aria-pressed="${i === slot}"
      aria-label="${i + 1}번 ${description}${target === i ? ' · 꽂을 자리' : ''}"
      data-target="${target === i}">${
        crop === null ? '+' : `<span>${stems[crop].hue} ${stems[crop].leaves}잎</span>`
      }</button>`
    })
    .join('')
  const tray = b.tray
    .map((crop) =>
      btn(
        'stem:' + crop,
        `${flower(crop)}<span>${itemName(crop)}<small>${stems[crop].hue} · ${stems[crop].leaves}잎</small></span>`,
        'sample',
        target < 0,
      ),
    )
    .join('')
  const metric = (label: string, n: number, goal: number, suffix: string, cap = false) => {
    const ok = cap ? n <= goal : n === goal
    return `<span class="${ok ? 'match' : full || n > goal ? 'miss' : ''}">${label}<b>${n}/${goal}${suffix}</b></span>`
  }
  const feedback =
    j.cost > b.budget
      ? `예산보다 ${j.cost - b.budget}잎 많아요`
      : !full
        ? `${5 - j.size}송이 더 꽂아 주세요`
        : j.count !== b.count
          ? `${b.hue} 꽃을 ${b.count}송이로 맞춰 주세요`
          : j.colors !== b.colors
            ? `${b.colors}가지 색을 써 주세요`
            : `전시하기 · 리본 ${j.ribbons}개`
  const tip =
    slot !== undefined && draft[slot] !== null
      ? '다른 칸과 자리를 맞바꾸거나 아래 꽃으로 바꿔요.'
      : full
        ? '바꾸고 싶은 꽃을 위에서 골라 주세요.'
        : '아래 꽃을 눌러 꽂아요. 같은 꽃을 또 써도 돼요.'
  return `<section class="designer"><div class="displayBoard">
    <div class="line between">${btn(toGallery, '‹ 전시회', 'link')}<h3>${b.title}</h3><b>최고 ${record(entry)}/3</b></div>
    <div class="fan">${bouquet(id, draft)}${holes}</div>
    <div class="limits" role="status">
      ${metric('꽃', j.size, 5, '송이')}${metric(b.hue, j.count, b.count, '송이')}
      ${metric('색', j.colors, b.colors, '가지')}${metric('예산', j.cost, b.budget, '잎', true)}
    </div>
    </div><div class="displayTools">
    <p class="stemTip">${tip}</p>
    <div class="samples">${tray}</div>
    <div class="bonuses"><b>전시하면 리본 1개 · 추가 조건마다 1개씩</b>
    ${j.bonuses.map((goal) => `<span class="${goal.met ? 'match' : ''}">${goal.met ? '✓' : '○'} ${goal.label}</span>`).join('')}</div>
    ${photoHint(g, id, draft, !!j.ribbons)}
    <div class="line">
      ${btn(slot === undefined ? 'clearDraft' : 'removeStem', slot === undefined ? '비우기' : '빼기', 'alt', slot === undefined ? !j.size : draft[slot] === null)}
      ${btn('exhibit', feedback, 'main', !j.ribbons)}
    </div>
    ${entry?.shown ? `<div class="row">${btn('restoreShown', '전시작 불러오기', 'link')}${btn('restoreBest', '최고작 불러오기', 'link')}</div>` : ''}
    <small>잎은 전시용 예산이에요. 꽃집 재고와 코인은 그대로예요.</small></div>
  </section>`
}

function finished(entry: Exhibit, shown: number[], hasPhoto: boolean) {
  const { id } = entry
  const b = briefs[id]
  const j = judge(b, shown)
  const resume = entry.draft.some((crop, i) => crop !== shown[i])
  return `<div class="exhibited">
    <h2>${b.title}</h2>${ribbons(j.ribbons)}
    <p>이번 전시 ${j.ribbons}개 · 최고 ${record(entry)}개</p>
    <div class="fan">${bouquet(id, shown)}</div>
    <p>${shown.map(itemName).join(' · ')}<br>${b.hue} ${j.count}송이 · ${j.colors}가지 색 · ${j.cost}/${b.budget}잎</p>
    <div class="box line"><div class="face">${portrait(id)}</div>
      <div><b>${customers[id]}</b><p>${b.reply}</p></div></div>
    ${
      j.ribbons === 3
        ? '<b class="match">추가 조건을 모두 맞췄어요!</b>'
        : '<b>리본을 더 받으려면</b><p>' +
          j.bonuses
            .filter((goal) => !goal.met)
            .map((goal) => goal.label)
            .join('<br>') +
          '</p>'
    }
    ${hasPhoto ? btn('open:fairPhoto', '꽃시장 기념사진 보기 ›', 'honey full') : ''}
    <div class="row">${btn('design:' + id, resume ? '이어서 꾸미기' : '다시 꾸미기', 'alt')}${btn(toGallery, '전시회 보기', 'main')}</div>
    <small>다시 전시해도 최고 기록은 남아요.</small></div>`
}

export function exhibitionPage(g: Game, page: string, id: number, slot?: number) {
  const entry = g.exhibits?.find((e) => e.id === id)
  if (page === 'design' && briefs[id]) return editor(g, id, entry, slot)
  if (page === 'exhibited' && entry?.shown) return finished(entry, entry.shown, !!g.fairPhoto)
  if (page === 'fairPhoto' && g.fairPhoto) return souvenir(g.fairPhoto)
  return gallery(g)
}

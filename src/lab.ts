import { flower } from './art.ts'
import { btn } from './button.ts'
import { itemName, type Game } from './engine.ts'
import { canStudy, currentCross, missingParents, pattern, variantIndex, variants, type Cross } from './research.ts'
import { plate, specimenIcon } from './specimens.ts'

const sampleName = (n: number) => variantIndex(n) < 0 ? itemName(n) : variants[variantIndex(n)].name
const sampleArt = (n: number) => variantIndex(n) < 0 ? flower(n) : specimenIcon(variantIndex(n))
const tally = (g: Game) => (g.research?.album.length ?? 0) + '/' + variants.length
export const labLink = (g: Game) => g.stage
  ? btn('open:lab', specimenIcon(0) + '연구 화단 · 새 품종 ' + tally(g) + '  ›', 'alt full labLink')
  : ''

const back = () => btn('open:lab', '‹ 연구 화단', 'link')
const number = (id: number) => String(id + 1).padStart(2, '0')

function albumPage(g: Game) {
  const album = g.research?.album ?? []
  const cards = variants.map((v, id) => {
    const missing = missingParents(album, id)
    const found = album.some((x) => x.id === id)
    const resume = g.research?.drafts.some((x) => x.id === id)
    const label = missing.length
      ? missing.map(number).join(' · ') + ' 발견 후'
      : found ? '기록 보기' : resume ? '이어서 교배' : '교배하기'
    return btn(
      (found ? 'specimen:' : 'trial:') + id,
      `<span>${number(id)}</span>${plate(id, found)}<b>${v.name}</b><small>${label}</small>`,
      'labCard' + (found ? ' collected' : ''),
      !!missing.length,
      number(id) + ' ' + v.name + ' · ' + label,
    )
  }).join('')
  return `<div class="line between">${btn('open:book', '‹ 꽃 도감', 'link')}<b>새 품종 ${tally(g)}</b></div>
    <p class="labIntro">${album.length === variants.length
      ? '여섯 품종이 모두 피었어요. 꽃을 눌러 교배 기록을 살펴보세요.'
      : '두 꽃의 무늬를 합쳐 새 품종을 찾아보세요. 화단의 꽃은 무료로 몇 번이든 쓸 수 있어요.'}</p>
    <div class="labCards">${cards}</div>`
}

const positions = [1, 2, 3, 4, 5, 6]
function dots(mask: number) {
  return positions.filter((n) => mask & (1 << (n - 1))).join('·') || '없음'
}
function dial(label: string, mask: number) {
  const petals = positions.map((n) => {
    const on = mask & (1 << (n - 1))
    return `<g transform="rotate(${(n - 1) * 60})">
      <path d="M0-3Q-18-24 0-32Q18-24 0-3" fill="${on ? '#ffda77' : '#fffef3'}" stroke="#c79558"/>
      <g transform="translate(0 -21) rotate(${-(n - 1) * 60})">
        ${on ? '<circle r="7" fill="#674431"/>' : ''}
        <text y="3.6" text-anchor="middle" font-size="10" font-weight="800" fill="${on ? 'white' : '#806556'}">${n}</text>
      </g></g>`
  }).join('')
  return `<div role="img" aria-label="${label} 점 위치 ${dots(mask)}"><b>${label}</b>
    <svg aria-hidden="true" viewBox="-34 -34 68 68">${petals}<circle r="8" fill="#fbad40" stroke="#c9853a"/><circle cx="-2" cy="-3" r="2.8" fill="#fff288"/></svg>
    <span>${dots(mask)}</span></div>`
}

function clue(cross: Cross) {
  const { left, target } = pattern(cross)
  const possible = variants[cross.id].pollen.some((pollen) =>
    positions.some((n) => pattern({ ...cross, pollen, turn: n - 1 }).match),
  )
  return possible
    ? '이 꽃에 ' + dots(left ^ target) + '번 점이 있는 꽃가루를 맞춰 보세요.'
    : '이 꽃에 맞는 꽃가루가 없어요. 첫 줄에서 다른 꽃을 골라 보세요.'
}

function trialPage(cross: Cross, tip?: string) {
  const { id, turn } = cross
  const v = variants[id]
  const { left, right, result, target, match } = pattern(cross)
  const choices = (kind: 'root' | 'pollen', list: number[], label: string) =>
    `<div class="labSamples"><b>${label}</b>${list.map((n) =>
      `<button data-cmd="${kind}:${n}" aria-pressed="${cross[kind] === n}" aria-label="${label} ${sampleName(n)}">
        ${sampleArt(n)}<span>${sampleName(n)}</span></button>`).join('')}</div>`
  const help = match ? '무늬가 같아요! 교배하면 꽃이 피어요.'
    : tip === 'clue' ? clue(cross)
    : tip === 'miss' ? dots(result ^ target) + '번이 달라요. 꽃이나 방향을 바꿔 보세요.'
    : '겹친 점은 사라져요. 두 꽃을 고르고 꽃가루를 돌려 예상 무늬를 목표와 맞추세요.'
  return `<div class="labTrial">
    <div><div class="line between">${back()}<h3>${number(id)} · ${v.name}</h3>${match ? '<span class="match">✓ 일치</span>' : btn('clue', tip === 'clue' ? '규칙' : '힌트', 'link')}</div>
    <div class="labDials">${dial('꽃', left)}${dial('꽃가루 +' + turn, right)}${dial('예상', result)}${dial('목표', target)}</div>
    <p role="status" class="labTip ${match ? 'match' : tip ?? ''}">${help}</p></div>
    <div class="labControls">
    ${choices('root', v.roots, '꽃')}${choices('pollen', v.pollen, '꽃가루')}
    <div class="line">${btn('rotate', '↻ 꽃가루 한 칸 돌리기', 'alt', false, '꽃가루 시계 방향으로 한 칸 돌리기 · 현재 ' + turn + '칸')}
    ${btn('cross', '교배하기', 'main')}</div></div></div>`
}

export function labPage(g: Game, page: string, id: number, tip?: string) {
  const album = g.research?.album ?? []
  if (page === 'trial' && canStudy(album, id))
    return trialPage(currentCross(g.research, id), tip)
  const saved = album.find((x) => x.id === id)
  if (page !== 'specimen' || !saved) return albumPage(g)
  const v = variants[id]
  return `<div class="line between">${btn('open:book', '‹ 꽃 도감', 'link')}<b>새 품종 ${tally(g)}</b></div>
    <div class="specimen">${plate(id, true)}
    <div><small>교배 기록 · ${number(id)}</small><h2>${v.name}</h2><p>${v.note}</p>
    <div class="labParents">${sampleArt(saved.root)}${sampleName(saved.root)} × ${sampleArt(saved.pollen)}${sampleName(saved.pollen)}</div>
    <small>꽃가루 ↻ ${saved.turn}칸 · 무늬 ${dots(v.target)}</small></div></div>
    <div class="row">${btn('trial:' + id, '다시 교배', 'alt')}
      ${g.potted === id ? btn('pot:off', '화분 보관', 'honey') : btn('pot:' + id, '정원에 놓기', 'honey')}
      ${btn('open:lab', '화단 보기', 'main')}</div>`
}

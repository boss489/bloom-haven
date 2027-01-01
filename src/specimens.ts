// Original botanical plates. Draw around the blossom's centre so the same
// flower can be used on a specimen label and on the full-size study page.
const rotate = (n: number, petal: string) =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 * i / n})">${petal}</g>`).join('')
const star = '<path d="M0-5Q1-1 5 0Q1 1 0 5Q-1 1-5 0Q-1-1 0-5" fill="currentColor"/>'
const heart = `<circle r="9" fill="#b55031"/><circle cy="-1" r="8" fill="#ffb224"/>${rotate(
  8, '<circle cy="-6" r="1.4" fill="#ffe778"/>'
)}<ellipse cx="-2" cy="-2" rx="3" ry="2" fill="#fff0a0"/>`

const violet = rotate(8, `
  <path d="M0 0Q-18-28 0-35Q18-28 0 0" fill="#fffbe8" stroke="#8654b5" stroke-width="1.6"/>
  <path d="M0 0Q-13-19-3-28L0-24L3-28Q13-19 0 0" fill="#c093f0"/>
  <path d="M0-3L-2-17L0-14L2-17Z" fill="#7846b0"/>
  <g color="#6e409f" transform="translate(0 -26)">${star}</g>`) + heart

const honey = `
  <path d="M-31-27Q-12-25 0-36Q15-24 31-27Q35 20 0 24Q-33 20-31-27" fill="#ffb426" stroke="#c46024" stroke-width="2"/>
  <path d="M-22-16Q-9-18 0-31Q10-15 23-16Q7 42-22-16" fill="#ffec74"/>
  <path d="M-22-11Q0 8 22-11Q-2 54-22-11" fill="#e0761c"/>
  ${[-2,-1,0,1,2].map(i => `<ellipse cx="${i * 7}" cy="${-12 + Math.abs(i) * 1.8}" rx="2" ry="3.5" fill="#994922"/>`).join('')}
  <path d="M-31-27Q-17-2 10 3L24-5Q9 33-15 19Q-32 11-31-27" fill="#ff9320"/>
  <path d="M31-27Q27-6-6 7L-10 21Q34 26 31-27" fill="#ffd834"/>
  <path d="M-25-10Q-21 4-11 8M25-5Q23 5 18 9" stroke="#fff6a7" stroke-width="4" fill="none"/>`

const roseLayer = rotate(5, `
  <path d="M-6 1C-36-22-9-41 2-30C22-34 28-9-6 1" fill="currentColor" stroke="#fffdf5" stroke-width="3"/>
  <path d="M-14-17Q-14-29-6-28" fill="none" stroke="#ffe2de" stroke-width="3"/>`)
const snow = `<g color="#ef7599">${roseLayer}</g>
  <g color="#d83e77" transform="rotate(32) scale(.69)">${roseLayer}</g>
  <path d="M-12 4C-23-25 27-17 10 5C4 15-16 6 0-4" fill="#b62b5c" stroke="#fff9e6" stroke-width="3"/>`

const bell = `
  <path d="M0 6V27M-7 5L-11 22M7 5L11 22" stroke="#ffc443" stroke-width="4"/>
  <path d="M-21 1C-23-38 23-38 21 1L29 14L18 13L11 19L0 15L-12 19L-18 13L-29 14Z" fill="#7654ad" stroke="#52347b" stroke-width="2"/>
  <path d="M-13 3C-18-34 17-33 12 2L20 13L10 17L0 13L-11 17L-20 13Z" fill="#cf99ed"/>
  <path d="M0-17L-7 11L0 14L7 11Z" fill="#ffda6b"/>
  <path d="M-11-7Q-10-13-5-15" fill="none" stroke="#fff2ff" stroke-width="4"/>
  <path d="M-16-21Q-5-20 0-15Q6-21 16-21L0-29" fill="#6da653"/>`
const butterfly = [-1, 1].map(s => `<g transform="scale(${s} 1)">
  <path d="M0 1Q14-41 36-28Q43 2 0 4" fill="#ff905f" stroke="#c84346" stroke-width="2"/>
  <path d="M1 4Q33-6 30 16Q22 41 1 4" fill="#ffbc7f" stroke="#cb5742" stroke-width="2"/>
  <path d="M0 3L31-22Q32-5 0 3L23 15Q12 19 0 3" fill="#ffe59e"/>
  <path d="M4-8Q13-27 23-25" fill="none" stroke="#ffefe1" stroke-width="4"/>
  <circle cx="26" cy="-9" r="3" fill="#a44848"/><circle cx="19" cy="17" r="3" fill="#c0534c"/>
  </g>`).join('') + heart

const moon = rotate(9, `
  <path d="M0 0C-13-23 8-39 19-32Q-3-25 9-7Z" fill="#acdcf9" stroke="#4e579e" stroke-width="1.6"/>
  <path d="M0-8Q-7-23 11-31Q2-24 0-8" fill="#fffef2"/>
  <circle cy="-15" r="2" fill="#fbf4be"/>`) +
  '<circle r="15" fill="#6861aa"/><circle r="12" fill="#ffc85b"/><circle cy="-1" r="10" fill="#fffaad"/><circle cx="-3" cy="-4" r="4" fill="#fffde9"/>'
const blooms = [violet, honey, snow, bell, butterfly, moon]
const bud = `<path d="M0 17Q-30 4 0-27Q30 4 0 17" fill="#fffad6" stroke="#749674" stroke-width="2"/>
  <path d="M0 20Q-20 16-21-7Q-3 3 0 11Q3 3 21-7Q20 16 0 20" fill="#729848"/>
  <path d="M-6-1Q-8-8 0-17" stroke="#eeda99" stroke-width="4" fill="none"/>`

export const specimenIcon = (id: number) =>
  `<svg viewBox="-42 -42 84 84" aria-hidden="true" stroke-linecap="round">${blooms[id]}</svg>`

export function plate(id: number, open: boolean) {
  const sky = open ? ['#dfd5fc','#ffe5a3','#ffd6db','#eed6fa','#ffdac3','#424784'][id] : '#d9ecd1'
  const foliage = [-1, 1].map(s => `<g transform="translate(80 103) scale(${s} 1)">
    <path d="M0 1Q6-25 48-28Q33 5 0 1" fill="#368565"/>
    <path d="M0 0Q12-14 39-24" fill="none" stroke="#a6d459" stroke-width="2"/>
    <path d="M0 0Q0-25 23-37Q27-16 0 0" fill="#81af45"/>
    <path d="M0 1Q18-15 38-3Q17 9 0 1" fill="#a5c94e"/></g>`).join('')
  const subject = open && id === 3
    ? `<path d="M80 90Q80-12 110 34M80 62Q61 6 52 44" fill="none" stroke="#497c43" stroke-width="5"/>
       <g transform="translate(45 61) rotate(18) scale(.9)">${bell}</g><g transform="translate(112 48) rotate(-15) scale(.77)">${bell}</g>`
    : `<g transform="translate(80 51)">${open ? blooms[id] : bud}</g>`
  return `<svg class="plate" viewBox="0 0 160 140" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 112V70a67 67 0 0 1 134 0v42Z" fill="${sky}"/>
    <path d="M18 100V70a62 62 0 0 1 124 0v30" stroke="#ffffef" stroke-opacity=".7" stroke-width="2" fill="none"/>
    <ellipse cx="80" cy="116" rx="76" ry="10" fill="#ac874a" opacity=".23"/>
    <g color="#fffde4"><g transform="translate(34 47) scale(1.4)">${star}</g>
    <g transform="translate(128 58)">${star}</g><g transform="translate(117 32)">${star}</g></g>
    <path d="M80 102Q77 77 80 52" stroke="#46794e" stroke-width="5" fill="none"/>
    ${foliage}${subject}
    <path d="M54 103H106L100 129Q80 137 60 129Z" fill="#db7951" stroke="#994830" stroke-width="2"/>
    <rect x="50" y="99" width="60" height="12" rx="4" fill="#ffa574" stroke="#994830" stroke-width="2"/>
    <path d="M58 103H68" stroke="#ffdab4" stroke-width="3"/>
    <g transform="translate(80 122) scale(1.45)" color="#ffe6a4">${star}</g></svg>`
}

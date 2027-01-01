import { bouquets } from './engine.ts'

const colors = [
  ['#fffefa', '#f6dbaa', '#ffb520'],
  ['#ff8899', '#e73f63', '#ffdf82'],
  ['#ffdb32', '#f38c12', '#8b4727'],
  ['#bf9aff', '#7548bd', '#ffe3a4'],
  ['#ff7a84', '#bf2441', '#ffbd7e'],
  ['#9ad8ff', '#5668c5', '#fff0cf'],
  ['#ffa3d4', '#e05899', '#ffb727'],
  ['#fff9e9', '#ecb38c', '#e68a2e'],
  ['#ffcbd8', '#eb6497', '#ffe247'],
  ['#a88eff', '#5745a2', '#ffe267'],
  ['#ff5b49', '#b82425', '#ffce66'],
  ['#ffaa5b', '#e55232', '#ffcf58'],
  ['#fff', '#badcca', '#ffcf70'],
  ['#79c6ff', '#335bcc', '#aaaaff'],
  ['#fff6ff', '#aa8ae9', '#ffbd36'],
]
const circle = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const svg = (v: string, content: string, cl = '') =>
  `<svg class="${cl}" aria-hidden="true" viewBox="${v}" stroke-linejoin="round" stroke-linecap="round" ${cl === 'soil' ? 'preserveAspectRatio="none"' : ''}>${content}</svg>`
export function blossom(id: number) {
  const [light, dark, center] = colors[id]
  const ring = (n: number, shape: string, c: string, angle = 0) =>
    repeat(
      n,
      (i) =>
        `<path fill="${c}" stroke="${dark}" stroke-width=".65" transform="rotate(${(i * 360) / n + angle})" d="${shape}"/>`,
    )
  if (id === 0)
    return (
      ring(10, 'M0 0C-4-7-7-20 0-21C7-20 4-7 0 0', light) +
      circle(0, 0.6, 8, '#d48721') +
      circle(0, -0.7, 7.4, center) +
      circle(-2, -3, 2.3, '#ffec77')
    )
  if (id === 2)
    return (
      ring(14, 'M0-5Q-5-12 0-21Q5-12 0-5', dark, 13) +
      ring(14, 'M0-5Q-6-14 0-21Q6-14 0-5', light) +
      circle(0, 0, 11.8, '#db841a') +
      circle(0, 0, 10, center) +
      repeat(11, (i) => circle(7 * Math.sin(i * 0.5712), 7 * Math.cos(i * 0.5712), 1, '#e8a651')) +
      circle(0, 0, 3, '#71371c')
    )
  if (id === 1)
    return `<path fill="${dark}" d="M-17-15Q-6-13 0-3Q6-12 16-16C22 22-23 24-17-15"/><path fill="${light}" d="M-11 2Q-14-12-1-20Q9-12 10-2Q3 12-11 2"/><path fill="#ff5774" d="M-17-14Q5-3 8 10Q-16 19-17-14"/><path d="M-14-8Q-14-1-10 2" stroke="#ffb2b3" stroke-width="3"/>`
  if (id === 3)
    return (
      repeat(
        8,
        (i) =>
          `<ellipse cx="${i % 2 ? 4 : -4}" cy="${8 - i * 3.8}" rx="5" ry="7" fill="${i % 3 === 0 ? dark : light}" transform="rotate(${i % 2 ? 22 : -22} 0 -4)"/>`,
      ) + circle(0, -22, 5, light)
    )
  if (id === 12)
    return (
      `<path d="M-6 19Q-12-14 8-12L17-5" stroke="#70982b" fill="none" stroke-width="3"/>` +
      repeat(
        3,
        (i) =>
          `<g transform="translate(${[8, -3, 16][i]},${[-6, 3, 8][i]}) rotate(-12)"><path d="M-6 1A6 7 0 1 1 6 1L9 6L4 5L0 8L-4 5L-9 6Z" fill="white" stroke="#9bcdaf"/></g>`,
      )
    )
  if (id === 5)
    return (
      circle(0, 0, 16, dark) +
      repeat(
        10,
        (i) =>
          `<g transform="translate(${13 * Math.sin(i * 1.3)},${13 * Math.cos(i * 1.3)}) scale(.49)">${ring(4, 'M0 0Q-16-16 0-17Q16-16 0 0', i % 2 ? light : '#829cf1')}${circle(0, 0, 3, center)}</g>`,
      ) +
      circle(0, 0, 7, light) +
      circle(0, 0, 2, center)
    )
  if (id === 8 || id === 10)
    return (
      ring(id === 8 ? 9 : 5, 'M0 1C-25-7-8-23 0-18C15-25 19-6 0 1', dark, 20) +
      ring(id === 8 ? 7 : 5, 'M0 1C-15-10-8-21 0-14C9-21 14-7 0 1', light) +
      circle(0, 0, 6, center) +
      repeat(6, (i) => circle(5 * Math.cos(i * 1.047), 5 * Math.sin(i * 1.047), 2, '#ffe58a'))
    )
  if ([4, 13].includes(id))
    return (
      ring(6, 'M0 0Q-21-17-3-19Q19-17 0 0', dark) +
      ring(5, 'M1 2Q-21-16 1-16Q12-14 1 2', light, 18) +
      circle(0, 0, 10, dark) +
      `<path d="M-7 5Q-11-9 5-7Q13-1 4 4Q6-3-3-2L1 3" fill="${light}"/>`
    )
  const n = [10, 0, 14, 0, 0, 0, 8, 6, 0, 5, 0, 13, 0, 0, 9][id]
  const shape = [7, 9, 14].includes(id) ? 'M0 3Q-12-9 0-22Q12-9 0 3' : 'M0 1C-6-4-8-19 0-19S6-5 0 1'
  return (
    ring(n, shape, dark, 12) +
    ring(n, shape, light) +
    (id === 11 || id === 14 ? '<g transform="scale(.62)">' + ring(n, shape, dark) + '</g>' : '') +
    circle(0, 1, 8, '#c67524') +
    circle(0, 0, 7, center) +
    circle(-2, -2, 2, '#ffe593')
  )
}
const herb = (head: string) =>
  `<path d="M1 2Q-3 14 1 32" stroke="#447b33" stroke-width="4" fill="none"/><path fill="#427c32" d="M1 33Q-20 32-21 14Q-6 14 1 29Q5 12 21 12Q20 30 1 33"/><path fill="#91c938" d="M0 29Q-18 25-21 14Q-4 14 0 29M2 29Q6 11 21 12Q10 15 2 29"/>${head}`
function bunch(ids: number[]) {
  return (
    `<path fill="#daa36d" d="M-25-7L-8 32H9L25-7Z"/><path fill="#f4d69d" d="M-25-8L10 9L-6 32Z"/>` +
    ids
      .slice(0, 4)
      .map(
        (id, i) =>
          `<g transform="translate(${[0, -14, 14, 0][i]},${[-14, -5, -5, 1][i]}) scale(.61) rotate(${[0, -25, 25, 0][i]})">${herb(blossom(id))}</g>`,
      )
      .join('') +
    `<path fill="#f06b6a" stroke="#bc4a51" stroke-width="1" d="M0 16C-24-1-25 32-3 19L-12 32L-4 29L0 19L6 32L11 32L4 18C26 30 21-2 0 16"/>${circle(0, 17, 4, '#ffad81')}`
  )
}
export function flower(id: number) {
  return svg(
    '-34 -35 68 70',
    id < 15
      ? `<g transform="translate(0 -7) scale(1.23)">${herb(blossom(id))}</g>`
      : bunch(bouquets[id - 15].needs.flatMap((n) => Array(n.count).fill(n.id))),
    'flower',
  )
}
// Each stem ends at (0, 32). Keep its roots in the same patch as it grows.
const shoot = `<path d="M0 32Q-4 20 1 13" fill="none" stroke="#397440" stroke-width="5"/>
  <path d="M0 19Q-18 22-19 5Q-2 3 0 19M0 15Q0-3 20-4Q19 13 0 15" fill="#91d548" stroke="#37793d" stroke-width="2"/>
  <path d="M-16 7Q-5 6-1 17M3 11Q7 0 17-2" fill="#dcf678"/>`
const seed = `<path d="M-10 30Q-9 19 4 18L3 23L11 23Q14 36-10 30" fill="#ffd789" stroke="#844829" stroke-width="2"/>
  <path d="M0 23Q-12 26-14 16Q-2 14 0 23Q-1 13 14 12Q12 23 0 23" fill="#bde657" stroke="#447b33" stroke-width="2"/>`
function bud(id: number) {
  const [light, dark] = colors[id]
  return `<path d="M0 9C-14 7-12-8 0-16C14-6 12 9 0 9" fill="${light}" stroke="${dark}" stroke-width="2"/>
    <path d="M0 8Q-4-4 8-9Q15 5 0 8" fill="${dark}"/>
    <path d="M-6-3Q-5-7-2-9" stroke="#fff" opacity=".72" stroke-width="2.5"/>
    <path d="M0 11Q-11 9-12-2Q-3 0 0 6Q3 0 12-2Q11 9 0 11" fill="#89c735" stroke="#407a36" stroke-width="1.6"/>`
}
export function cropArt(id: number, phase: 'dry' | 'sprout' | 'bud' | 'opening' | 'ripe') {
  const side =
    phase === 'dry' ? seed :
    phase === 'sprout' ? shoot :
    herb(phase === 'ripe' ? blossom(id) : bud(id))
  const center = phase === 'opening' ? herb(`<g transform="scale(.74)">${blossom(id)}</g>`) : side
  const stem = (x: number, y: number, scale: number, angle: number, plant: string) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(0 -32)"><g class="sway">${plant}</g></g>`
  return svg(
    '0 0 110 96',
    `<ellipse cx="55" cy="80" rx="37" ry="7" fill="#602b1c" opacity=".38"/>
     ${stem(32, 77, 0.74, -19, side)}${stem(78, 75, 0.81, 17, side)}${stem(55, 79, 1.28, -4, center)}`,
    'crop',
  )
}
function bedSoil(surface: string, edge: string, wet = false) {
  return svg(
    '0 0 110 70',
    `
 <path fill="#659040" opacity=".58" d="M9 17Q10 12 20 12H90Q102 12 102 19L110 60Q111 70 100 70H10Q-1 70 0 60Z"/>
 <path fill="#844829" d="M9 7Q10 2 19 2H91Q100 2 101 8L109 54Q110 66 99 66H11Q0 66 1 54Z"/>
 <path d="M10 6Q10 2 20 2H90Q99 2 100 6L108 49Q109 58 100 58H10Q1 58 2 49Z" fill="${edge}" stroke="#b96e39" stroke-width="2"/>
 <path d="M13 9Q14 6 21 6H88Q96 6 96 10L103 44Q105 52 98 52H12Q6 52 7 45Z" fill="#965136"/>
 <path d="M12 18Q16 11 27 12Q48 8 55 12Q83 9 97 16L103 45Q104 52 98 52H12Q6 52 7 45Z" fill="${surface}"/>
 <path stroke="#fbd88f" fill="none" stroke-width="2.4" d="M5 52Q6 56 12 56H89M12 8Q13 3 21 3H91"/>
 ${repeat(17, (i) => `<ellipse cx="${16 + ((i * 23) % 78)}" cy="${16 + ((i * 7) % 32)}" rx="${1.4 + (i % 3)}" ry="1.5" fill="${i % 2 ? '#582b25' : edge}" opacity=".55"/>`)}
 ${wet ? `<path d="M13 40q8-6 17 0q-7 6-17 0M79 22q6-5 14 0q-8 5-14 0M84 45q7-6 14-1q-5 5-14 1" fill="#68bad3"/>
 <path d="M16 39h7m60-18h6m-1 22h5" stroke="#d9ffff" stroke-width="2"/>` : ''}`,
    'soil',
  )
}
export const soil = bedSoil('#ba6841', '#e9a560')
export const wetSoil = bedSoil('#703d35', '#ce8551', true)
export const ripeSoil = bedSoil('#994e30', '#ffdb4f')

const shapes: Record<string, string> = {
  mail: `<path d="M3 16L20 3L37 16V34H3Z" fill="#da8960"/>
    <rect x="8" y="6" width="24" height="24" rx="3" fill="#fff9df"/>
    <path d="M13 12H27M13 17H21" stroke="#dc9f74"/>
    <path d="M3 16L20 26L37 16V34H3Z" fill="#ffc765"/>
    <path d="M3 34L20 22L37 34Z" fill="#ffdf91"/>
    <g transform="translate(20 24) scale(.35)" stroke="none">${blossom(4)}</g>`,
  camera: `<rect x="6" y="6" width="8" height="9" rx="2" fill="#ef8c62"/>
    <path d="M15 12L18 5H28L31 12" fill="#9bd7bc"/>
    <rect x="2" y="11" width="36" height="23" rx="5" fill="#65b8ab"/>
    <path d="M3 17H37" stroke="#f6db99" stroke-width="4"/>
    <circle cx="21" cy="22" r="10" fill="#ffe4a8"/><circle cx="21" cy="22" r="6" fill="#4c6687"/>
    <circle cx="19" cy="20" r="2.5" stroke="none" fill="#fff"/>`,
  medal: `<path d="M13 17L5 36L13 33L17 38L22 21L25 38L30 32L36 35L28 16Z" fill="#ee7663"/>
    <circle cx="20" cy="15" r="13" fill="#ffcb51"/><circle cx="20" cy="15" r="10" fill="#efa039" stroke="#ffefa5"/>
    <g transform="translate(20 15) scale(.41)" stroke="none">${blossom(0)}</g>`,
  basket: `<path d="M9 24Q8-12 31 16V24" stroke-width="4" fill="none"/>
    <g stroke="none"><g transform="translate(10 14) scale(.42)">${blossom(4)}</g>
    <g transform="translate(29 14) scale(.41)">${blossom(2)}</g>
    <g transform="translate(20 13) scale(.5)">${blossom(0)}</g></g>
    <path d="M4 20H36L32 35H8Z" fill="#df9047"/>
    <path d="M12 24L14 31M20 24V31M28 24L26 31" stroke="#ffdc8a"/>
    <rect x="2" y="18" width="36" height="6" rx="3" fill="#ffd781"/>`,
  coin: '<circle cx="20" cy="21" r="17" fill="#ef9629" stroke="#b96a27"/><circle cx="20" cy="18.5" r="16" fill="#ffd450" stroke="#ffed8b"/><circle cx="20" cy="19" r="12" fill="#ffb42a" stroke="#ed922a"/><path fill="#fff189" stroke="none" d="M20 7L23 16L31 19L23 22L20 31L17 22L9 19L17 16Z"/>',
  gem: '<path fill="#b886e8" stroke="#814cb9" d="M3 15L11 6H29L37 15L20 35Z"/><path fill="#e2b1ff" stroke="none" d="M4 15L11 7H28L36 15Z"/><path fill="#fce9ff" stroke="none" d="M12 15L20 7L26 15Z"/><path fill="#a259d4" stroke="none" d="M27 15H36L20 34Z"/><path fill="#f2daff" stroke="none" d="M4 15H12L20 34Z"/>',
  drop: '<path fill="#55c9fa" stroke="#fff" stroke-width="3" d="M20 2C13 12 6 17 6 24C6 42 34 42 34 24C34 17 27 12 20 2Z"/><path d="M16 17Q10 23 15 28" fill="none" stroke="#dcffff" stroke-width="4"/>',
  gear: '<path d="M16 3H24L25 8L29 10L34 9L38 16L34 20V23L37 27L32 33L27 31L24 33L23 37H16L15 33L11 31L6 33L2 26L6 23V18L2 15L6 9L11 10L15 8Z" fill="#77a399"/><circle cx="20" cy="20" r="7" fill="#fff8df"/>',
  book:
    '<path d="M5 9L31 5L35 32L11 36Q5 36 5 31Z" fill="#fff2c5"/><path d="M7 5L30 3L33 29L9 32Q6 32 5 34V8Z" fill="#68b897"/><path d="M10 6L12 30M21 29L21 37L24 34L27 36V28" fill="#ef9276"/><g transform="translate(21 16) scale(.45)" stroke="none">' +
    blossom(0) +
    '</g>',
  house:
    '<path d="M7 15H33V35H7Z" fill="#ffdfa4"/><path d="M12 35V23H20V35M24 23H29V29H24Z" fill="#86cac9"/><path d="M3 15L8 5H32L37 15V18Q33 23 29 18Q24 23 20 18Q15 23 11 18Q7 23 3 18Z" fill="#f18576"/><path fill="#fff6d3" stroke="none" d="M14 6H18L16 18Q14 21 11 18ZM22 6H26L29 18Q26 21 24 18Z"/>',
  grow: '<path d="M4 31Q20 20 36 31L33 35H6Z" fill="#cc8650"/><path d="M20 29Q19 18 28 12" fill="none" stroke="#468461" stroke-width="3"/><path fill="#a5cc55" d="M21 22Q0 24 4 8Q22 8 21 22"/><path fill="#64be74" d="M22 18Q17 4 36 3Q38 19 22 18"/><path d="M8 13L17 19M25 14L31 8" stroke="#68954a"/>',
  task: '<rect x="7" y="6" width="26" height="31" rx="4" fill="#ebad69"/><path d="M11 11H29V32H11Z" fill="#fff8db" stroke-width="1.3"/><rect x="14" y="3" width="12" height="8" rx="3" fill="#f38072"/><path d="M15 21L19 25L26 17" stroke="#399b73" stroke-width="4" fill="none"/>',
  cart:
    '<path d="M6 18L15 6M33 18L25 6" stroke-width="4"/><path d="M4 17H36L32 34H8Z" fill="#e7a558"/><path d="M13 21L15 30M20 21V30M27 21L25 30"/><rect x="2" y="13" width="36" height="7" rx="3" fill="#ffd699"/><path d="M20 17Q4 2 12 8M19 17Q30 2 29 9" fill="#ffcb4a"/><g transform="translate(20 19) scale(.47)" stroke="none">' +
    blossom(6) +
    '</g>',
  star: '<path fill="#ffdb67" stroke="#de8b3d" d="M20 2L26 14L39 15L29 25L31 38L20 31L8 38L10 25L1 15L14 14Z"/>',
  lock: '<path d="M11 20V13A9 9 0 0 1 29 13V20" fill="none" stroke-width="4"/><rect fill="#ffc967" x="6" y="17" width="28" height="20" rx="5"/><path d="M20 24V30" stroke-width="4"/>',
}
export const icon = (name: string) =>
  svg('0 0 40 40', '<g stroke="#744632" stroke-width="2.2">' + shapes[name] + '</g>', 'icon ' + name)

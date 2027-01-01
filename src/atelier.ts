// Customer miniatures. Each face is framed by the customer's own silhouette and work clothes.
let drawing = 0
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const circle = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`
const path = (d: string, fill = 'none', stroke = 'none', w = 1.6) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const flower = (x: number, y: number, size: number, color: string) =>
  `<g transform="translate(${x} ${y}) scale(${size})">${path('M0 -3C-6 -10 -10 -2 -4 0C-11 5 -3 10 0 4C3 10 11 5 4 0C10 -2 6 -10 0 -3', color)}${circle(0, 0, 2.7, '#f7ad2f')}${circle(-0.4, -0.7, 1.8, '#ffe56d')}</g>`
const ink = '#613c35'
const neighbors = [
  // backdrop, skin, hair, blouse, head tilt
  ['#ffd0ac', '#ffdab0', '#975137', '#ec795e', -5],
  ['#b8e2ec', '#f6bb8a', '#624135', '#4684ae', 4],
  ['#f8d99d', '#ffccaa', '#934960', '#749f91', -6],
  ['#d1e6be', '#ffe0b8', '#59403d', '#da8c6b', 1],
  ['#fddd94', '#df996a', '#713e2e', '#4d9180', -4],
  ['#a4dcca', '#f3b987', '#414360', '#fff2d3', 4],
  ['#ffcbce', '#ffdbaf', '#b95b37', '#96ac48', -6],
  ['#bcd6ed', '#e2a577', '#3a3948', '#f8bd61', 2],
] as const

function headdress(id: number) {
  switch (id) {
    case 0:
      return (
        path(
          'M22 24C11 24 10 9 25 10C28 -1 44 -1 48 6C62 0 71 18 58 22L57 29Q40 22 23 29Z',
          '#fff9e4',
          '#975137',
        ) +
        path('M20 22Q35 18 60 21L57 27Q40 22 23 28Z', '#ffdda4') +
        path('M29 20L26 15M37 18V10M46 19L48 14', 'none', '#ebc28b', 2) +
        flower(56, 24, 0.86, '#fc7482')
      )
    case 1:
      return (
        path('M16 27C6 8 58 -5 67 21L59 29Z', '#4e91c6', '#344767', 2) +
        path('M17 25Q41 18 62 24L59 30Q34 25 18 31Z', '#ffbf53', '#384563') +
        path('M18 28Q41 22 62 27Q51 37 28 32Z', '#314e73', '#3b3448') +
        path('M30 14L46 11L47 20L31 22Z', '#fff9e6', '#693932', 1.2) +
        path('M31 15L39 18L45 12', 'none', '#be6b50')
      )
    case 2:
      return (
        path(
          'M16 28Q7 20 19 11Q31 2 48 7Q71 8 68 23Q66 28 57 30Q45 19 16 28Z',
          '#b87eb3',
          '#713c65',
          2,
        ) +
        path('M17 24Q23 9 46 10Q30 4 17 14Q10 20 17 24', '#eca0bd') +
        path('M47 8L50 3', 'none', '#80437a', 4) +
        path('M52 28L64 11', 'none', '#70463e', 3.5) +
        path('M61 15Q63 6 70 5Q71 13 64 16Z', '#f58261', '#763650')
      )
    case 3:
      return (
        path('M56 22Q60 25 62 32', 'none', '#e3af67', 3) +
        circle(58, 24, 3, '#ffeca2') +
        circle(61, 29, 2, '#fff6cc')
      )
    case 4:
      return (
        path('M16 45L13 19L16 16L20 44Z', '#ffca44', ink) +
        path('M13 19L12 13L16 16Z', '#fff4c5', ink, 1)
      )
    case 5:
      return (
        path('M17 26C2 13 22 12 35 5Q45 0 60 10C74 14 68 23 61 27Z', '#fffae6', '#363857', 2) +
        path('M16 22Q39 14 63 23L60 30Q40 25 18 29Z', '#3a5176', '#303850') +
        path('M22 27Q45 21 66 27Q56 35 32 32Z', '#313149') +
        path('M41 12V22M35 17Q41 26 47 17M38 15H44', 'none', '#ffbd45', 2.3) +
        circle(41, 12, 2, '#ffd75b')
      )
    case 6:
      return (
        path('M16 24C20 -2 60 -3 64 24Z', '#ffdc83', '#99532c', 2) +
        path('M18 18Q39 13 62 18L65 26H15Z', '#cd6762') +
        path('M5 28C5 17 75 17 75 29Q75 36 64 36Q43 24 16 36Q4 38 5 28Z', '#ffc659', '#8b542d', 2) +
        path('M10 28Q33 20 68 27', 'none', '#fff2ae', 2.8) +
        flower(54, 21, 1, '#fff7d8') +
        flower(64, 25, 0.76, '#ff8081')
      )
    default:
      return (
        path('M17 24Q15 13 29 8Q56 -3 64 19L61 23Q39 14 17 24Z', '#778b6b', '#354a43', 2) +
        path('M17 19Q43 9 62 16L64 23Q41 17 16 26Z', '#96b28a', '#354a43', 1.5) +
        path('M48 14H56V21H48Z', '#ffe2a6', '#624235', 1)
      )
  }
}

function uniform(id: number) {
  switch (id) {
    case 0:
      return (
        path('M21 79L23 62L28 60L29 68H51L52 60L57 62L59 79Z', '#fff3dc', ink) +
        path('M40 65Q26 56 30 70L40 67Q55 77 51 61Z', '#d74747', ink)
      )
    case 1:
      return (
        path('M23 62L33 78L39 64L50 76L56 62L48 60L39 64L31 60Z', '#fff5d6', '#274869') +
        path('M54 59L61 63L35 81H25Z', '#a56240', ink)
      )
    case 2:
      return (
        path('M21 80L27 60L32 61V66H50L48 61H53L60 80Z', '#ffdfa2', ink) +
        circle(33, 72, 3, '#fe7e6c') +
        circle(47, 76, 4, '#4697ad') +
        circle(50, 70, 1.5, '#ea6b81')
      )
    case 3:
      return (
        path('M27 60Q30 75 40 65Q50 75 54 60Z', '#fff6de', ink) +
        path('M40 67V80', 'none', '#99513d') +
        circle(40, 73, 2.1, '#ffea90')
      )
    case 4:
      return (
        path('M23 62L23 82H57L56 62L51 59L50 68H30L29 59Z', '#995c39', ink) +
        circle(27, 69, 2.4, '#ffd967') +
        circle(53, 69, 2.4, '#ffd967')
      )
    case 5:
      return (
        path('M17 65L36 78H44L63 65L53 60L41 69L28 60Z', '#394d78', ink) +
        path('M27 63L40 72L54 63', 'none', '#fff7e0', 2) +
        path('M35 69L40 67L46 69L43 74L46 80H35L37 74Z', '#f15d57', ink)
      )
    case 6:
      return (
        path('M24 61L26 80H54L56 61L51 60L49 67H31L29 60Z', '#60988c', ink) +
        flower(42, 74, 0.8, '#fff5ce')
      )
    default:
      return (
        path('M22 61L33 75H48L59 60', 'none', '#3c383c', 3) +
        path('M26 80V68H32L35 65H45L48 68H54V80Z', '#4d5563', '#3c383c', 2) +
        circle(40, 74, 7, '#dad4bb') +
        circle(40, 74, 5, '#29384c') +
        circle(42, 72, 2, '#8dc7c6')
      )
  }
}

export function portrait(id: number, framed = true): string {
  const [paper, skin, hair, shirt, tilt] = neighbors[id] ?? neighbors[0]
  const key = 'bhface' + ++drawing
  const happy = id === 0 || id === 6
  const fringe = [
    'M16 38Q14 18 37 18Q62 16 63 41Q51 40 45 28Q38 39 26 38L28 34Q22 39 16 39Z',
    'M16 42Q9 17 35 17Q67 13 63 42L56 33L48 34L48 30L32 36L33 31L24 36L21 43Z',
    'M16 44Q6 13 38 14Q73 15 62 45Q58 26 50 28Q43 36 29 38L33 32Q21 36 16 44Z',
    'M15 44Q9 11 40 12Q68 12 65 44Q56 39 53 26Q36 37 26 36L30 32L22 36Z',
    'M17 43Q10 37 16 29Q9 25 20 20Q16 11 26 12Q30 3 38 10Q49 2 53 12Q68 8 62 22Q73 27 63 42Q60 39 56 30Q51 34 46 29Q41 35 35 30Q30 35 26 31Q26 35 20 36Z',
    'M15 42Q8 14 41 18Q68 15 65 42L59 37L53 29Q41 36 32 34L35 30Q20 32 15 42Z',
    'M15 44Q7 20 37 19Q72 16 65 43Q58 41 56 34Q52 39 46 33Q42 39 36 33Q31 39 25 35Z',
    'M16 44Q5 14 36 13Q69 8 63 43L58 36L53 39L54 31L44 36L45 30L33 37L34 30L24 39L21 36Z',
  ]
  const eye = (x: number) =>
    happy
      ? path(`M${x - 3.6} 47q3.5 -6 7.2 0`, 'none', '#423039', 2.7)
      : `<ellipse cx="${x}" cy="45" rx="2.7" ry="4.2" fill="#3b2830"/>${circle(x - 0.7, 43.5, 1.05, '#fffbea')}`
  const figure = `
    ${id === 3 ? circle(35, 14, 13, ink) + circle(36, 14, 12, hair) + path('M22 16Q29 22 47 16', 'none', '#e8ad67', 3) : ''}
    ${[0, 2, 5, 6].includes(id) ? path('M17 66Q10 62 13 42Q11 14 39 17Q70 11 66 44Q67 67 75 67Q58 78 44 67Q20 78 9 65Z', hair, ink, 2) : ''}
    ${path('M10 83Q12 60 33 58L48 58Q69 60 70 83Z', shirt, ink, 2)}
    ${uniform(id)}
    <g transform="rotate(${tilt} 40 40)">
    ${repeat(2, (i) => circle(19 + 42 * i, 46, 6.5, ink) + circle(19 + 42 * i, 46, 5, skin) + circle(19 + 42 * i, 47, 2.6, '#db815e'))}
    ${path('M18 40Q17 16 40 16Q64 17 62 41Q64 62 40 63Q16 62 18 40Z', skin, ink, 1.8)}
    ${path('M21 52Q38 69 60 51Q56 62 40 62Q24 61 21 52', '#b3473030')}
    ${path(fringe[id] ?? fringe[0], hair, ink, 1.6)}
    ${path('M21 26Q24 18 33 17M38 15L41 15', 'none', '#fff0b04a', 3)}
    ${headdress(id)}
    ${repeat(2, (i) => `<ellipse cx="${25 + 30 * i}" cy="51" rx="4.2" ry="2.5" fill="#f57870" opacity=".58"/>`)}
    ${id === 4 ? path('M19 45Q25 56 36 51Q40 49 45 51Q55 55 61 46Q61 65 40 66Q21 65 19 45Z', hair, ink, 1.3) : ''}
    ${eye(30)}${eye(50)}
    ${id === 3 || id === 7 ? `<g stroke="${id === 3 ? '#94623e' : '#30293a'}" stroke-width="2" fill="none"><circle cx="30" cy="45" r="8"/><circle cx="50" cy="45" r="8"/><path d="M38 44Q40 42 42 44M18 42L22 44M58 44L62 42"/></g>` : ''}
    ${[1, 4, 5, 7].includes(id) ? path('M26 38Q30 36 33 38M47 38Q50 36 54 38', 'none', hair, 2) : ''}
    ${[0, 2, 5].includes(id) ? path('M36 53Q39 54 44 53Q44 60 40 59Q36 59 36 53Z', '#ed7964', ink) : path('M36 54Q40 58 44 54', 'none', id === 4 ? '#ffdeb1' : ink, 2)}
    ${id === 2 ? path('M51 51L58 49', 'none', '#65b5c7', 2.5) : ''}
    ${id === 6 ? repeat(2, (i) => circle(20 + 40 * i, 57, 6, hair) + circle(21 + 38 * i, 64, 5, hair) + flower(22 + i * 36, 67, 0.63, '#ffd868')) : ''}
    </g>`
  if (!framed) return figure
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 80 80" stroke-linecap="round" stroke-linejoin="round">
    <defs><clipPath id="${key}"><circle cx="40" cy="40" r="40"/></clipPath></defs>
    <g clip-path="url(#${key})">
    ${circle(40, 40, 40, paper)}${circle(16, 26, 18, '#fff5cb')}
    ${figure}</g></svg>`
}

// The same fabric dyes appear in the flower shop's curtains, awning and counter.
const dyes = [
  ['#ffad76', '#ed755a', '#b14a42'],
  ['#9ee5ea', '#61afc4', '#3b7996'],
  ['#e2c2f1', '#b48ed7', '#875ca9'],
  ['#ffced0', '#ef8a9d', '#ba5372'],
]
const wood = '#85452d'

function roomObjects(dye: string[]) {
  return `<defs>
    <linearGradient id="atelier-window" x2="0" y2="1">
      <stop stop-color="#73cee4"/><stop offset="1" stop-color="#fff4b2"/>
    </linearGradient>
    <linearGradient id="atelier-wall" x2="0" y2="1">
      <stop stop-color="#dd8e54"/><stop offset=".3" stop-color="#ffdfa3"/><stop offset="1" stop-color="#fff0be"/>
    </linearGradient>
    <linearGradient id="atelier-desk" x2="0" y2="1">
      <stop stop-color="#a25134"/><stop offset=".24" stop-color="#e7965e"/><stop offset="1" stop-color="#f6ba72"/>
    </linearGradient>
    <g id="atelier-sprig">
      ${path('M0 0Q-9 -5 -12 -17Q-4 -17 -1 -7Q-5 -19 0 -23Q7 -22 3 -10Q10 -19 14 -14Q11 -5 0 0', '#519558', '#37674d')}
      ${path('M0 -1L-8 -13M0 -1L1 -18M0 -1L9 -12', 'none', '#a6d567', 1.9)}
    </g>
    <g id="atelier-pot">
      ${path('M-12 -16H12L9 -1Q0 2 -9 -1Z', 'currentColor', wood, 1.7)}
      ${path('M-11 -13H11L9 -1H6L7 -9H-10Z', '#8d4c433f')}
      ${path('M-6 -8L-5 -3', 'none', '#fff4c3', 2.5)}
      <rect x="-14" y="-17" width="28" height="6" fill="currentColor" rx="2" stroke="${wood}" stroke-width="1.6"/>
      ${path('M-11 -15H7', 'none', '#fff4c3', 1.7)}
    </g>
    <g id="atelier-bunch">
      <use href="#atelier-sprig" transform="translate(-2 -12) rotate(-43)"/>
      <use href="#atelier-sprig" transform="translate(1 -13) rotate(47)"/>
      <use href="#atelier-sprig" transform="translate(0 -19)"/>
      ${flower(-10, -29, 0.96, '#ffe080')}${flower(0, -34, 1.17, 'currentColor')}
      ${flower(10, -26, 1.05, '#fffbdc')}${flower(-3, -22, 1.08, 'currentColor')}
    </g>
    <g id="atelier-lamp">
      ${circle(0, 0, 23, '#fff7943b')}${circle(0, 0, 14, '#fffa8a65')}
      ${path('M0 -45V-10', 'none', wood, 2)}
      ${circle(0, 0, 7, '#fff6be')}
      ${path('M-11 -2L-3 -13H3L11 -2Z', dye[1], wood, 1.7)}
      ${path('M-8 -4L-3 -10', 'none', dye[0], 2)}
      ${path('M-11 -2H11', 'none', '#ffce74', 2)}
    </g>
  </defs>`
}

const use = (name: string, x: number, y: number, s = 1, color = '#fff5de', rot = 0) =>
  `<use href="#atelier-${name}" transform="translate(${x} ${y}) scale(${s}) rotate(${rot})" color="${color}"/>`
const plant = (x: number, y: number, s: number, petals: string, vase = '#ffbb70') =>
  use('pot', x, y, s, vase) + use('bunch', x, y, s, petals)
function windowView(dye: string[]) {
  return `<rect x="92" y="-9" width="176" height="87" rx="9" fill="url(#atelier-window)" stroke="${wood}" stroke-width="6"/>
    ${circle(197, 23, 17, '#fffbe8')}
    ${path('M100 24Q114 16 123 20Q135 3 151 19Q171 17 177 24Z', '#fffef2')}
    ${path('M94 60L94 48L135 32L163 47L187 39L218 48L264 24V67Z', '#84cbaa')}
    ${path('M93 45Q133 41 149 51Q183 35 224 47Q245 38 266 43V74H93Z', '#b4db69')}
    ${path('M93 58Q161 42 189 59Q227 45 266 51V77H93Z', '#85bb5a')}
    ${repeat(16, (i) => circle(98 + i * 11, 67 - ((i * 7) % 12), 2.5, i % 2 ? '#f8d873' : '#fffbe5'))}
    ${path('M179 8L118 69H138L198 8ZM208 8L148 69H155L215 8Z', '#fff8d651')}
    ${path('M141 0V73M219 0V73M94 30H266', 'none', '#b9683f', 7)}
    ${path('M140 0V73M218 0V73M94 29H266', 'none', '#ffde97', 3)}
    <rect x="86" y="72" width="188" height="8" rx="3" fill="#ffc36e" stroke="${wood}" stroke-width="2"/>
    ${repeat(
      2,
      (i) => `<g transform="translate(${i ? 360 : 0} 0) scale(${i ? -1 : 1} 1)">
      ${path('M86 -6H143Q143 32 107 48Q116 58 120 72Q99 83 80 74Q83 56 91 47Q76 18 86 -6Z', dye[1], dye[2], 2)}
      ${path('M90 1L97 44Q111 31 110 1M104 45Q130 24 132 1H118Q119 28 104 45M98 51Q97 68 91 74L104 75Z', dye[0])}
      ${path('M92 49L88 68M102 41Q114 24 114 13', 'none', dye[2], 1.6)}
      ${path('M90 44H109V50H90Z', '#ffd574', wood)}
      ${flower(105, 48, 0.92, '#fffae2')}
      </g>`,
    )}
  `
}

function shelves(tier: number, dye: string[]) {
  return `${repeat(
    2,
    (i) => `<g transform="translate(${i ? 283 : 5} 0)">
    <rect x="2" y="12" width="68" height="105" rx="5" fill="#b76540" stroke="${wood}" stroke-width="3"/>
    ${repeat(
      2,
      (j) => `<rect x="7" y="${18 + 41 * j}" width="58" height="36" rx="4" fill="#8c4b32"/>
      <rect x="-1" y="${50 + 41 * j}" width="74" height="6" rx="2" fill="#f4ad65" stroke="${wood}" stroke-width="2"/>
      ${path('M2 ' + (52 + 41 * j) + 'H69', 'none', '#ffda83', 1.8)}`,
    )}
    ${
      !i
        ? plant(23, 49, 0.76, '#ff8596') +
          use('pot', 50, 49, 0.87, '#7ac6bc') +
          use('sprig', 50, 35, 0.74) +
          plant(38, 90, 0.91, '#ffec79', '#8bc6bc') +
          use('pot', 17, 90, 0.6, '#ff835d') +
          use('pot', 57, 90, 0.6, '#ff835d')
        : plant(26, 90, 0.84, '#ffa2b1') +
          plant(51, 90, 0.7, '#ffe87f', '#fff4d2') +
          (tier >= 2
            ? plant(22, 49, 0.76, '#c0a0e9') + plant(50, 49, 0.86, '#fd7881', dye[0])
            : use('pot', 21, 49, 0.81, dye[0]) +
              use('pot', 50, 49, 0.9, '#ffbd59') +
              use('pot', 49, 39, 0.85, '#ffbd59'))
    }
    </g>`,
  )}
    ${path('M0 0H360V10H0Z', '#ba6440', wood, 2)}
    ${path('M0 6H360', 'none', '#f6a357', 2)}
    ${
      tier >= 2
        ? `${path('M84 4Q179 50 276 4', 'none', '#497845', 4)}
      ${repeat(15, (i) => flower(89 + i * 13, 27 - (i - 7) ** 2 * 0.42, 0.77 + (i % 3) * 0.13, ['#fff3d9', dye[0], '#ff858e', '#ffe785'][i % 4]))}
      ${use('lamp', 127, 32)}${use('lamp', 233, 32)}`
        : ''
    }
    ${
      tier >= 3
        ? repeat(
            2,
            (i) => `<g transform="translate(${i ? 334 : 26} 0)">
      ${path('M-42 -3Q-28 12 -16 12L-22 25L-11 22L-6 36L0 22L7 23L11 13Q28 15 36 1Z', '#589057', '#41684a')}
      ${repeat(7, (j) => flower(-27 + j * 9, 12 - (j - 3) ** 2 * 1.15, 1.22, j % 2 ? '#f896aa' : '#fff1a3'))}
      ${use('lamp', i ? -53 : 53, 23, 0.86)}
    </g>`,
          )
        : ''
    }`
}

function shopCat() {
  return `<g transform="translate(179 82)">
    ${path('M8 9C28 18 41 2 33 -5C29 -10 25 -8 27 -2Q31 5 13 3Z', '#ffb059', wood, 1.7)}
    ${path('M-13 -4Q6 -23 19 -6Q26 6 15 10H-13Z', '#ffb059', wood, 1.9)}
    ${path('M2 -9Q6 -10 7 -6M9 -10L12 -5', 'none', '#cd6c3e', 2.6)}
    ${path('M-22 7Q-29 5 -24 -6L-25 -16L-16 -11H-8L0 -16V-5Q5 9 -10 10Z', '#ffbd6a', wood, 1.7)}
    ${path('M-22 -7L-23 -12L-18 -8M-6 -8L-2 -12L-3 -6', '#f77d63')}
    ${path('M-13 -9V-6M-18 -9L-17 -7M-9 -9L-10 -7', 'none', '#d56942', 2)}
    ${path('M-22 6Q-13 -3 -3 6Q-5 10 -13 9Q-20 9 -22 6', '#fff5cd')}
    ${path('M-21 0Q-19 3 -16 0M-10 0Q-7 3 -5 0M-14 4Q-12 6 -11 4M-27 2L-22 3M-4 3L1 2', 'none', ink, 1.5)}
    ${circle(-12.5, 3, 1.5, '#ae5542')}
    ${path('M-13 11Q-13 6 -8 6Q-3 6 -3 11Z', '#fff9e6', wood)}
  </g>`
}

export function interior(shop: number, decor: number): string {
  const dye = dyes[decor] ?? dyes[0]
  const key = 'bhat' + ++drawing + '-'
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 360 130" stroke-linecap="round" stroke-linejoin="round">
    ${roomObjects(dye)}
    <rect width="360" height="130" fill="url(#atelier-wall)"/>
    ${windowView(dye)}${shelves(shop, dye)}
    <rect x="35" y="95" width="290" height="53" fill="url(#atelier-desk)" stroke="${wood}" stroke-width="3"/>
    ${repeat(14, (i) => path('M' + (50 + i * 20) + ' 102v30', 'none', '#b96d42', 1.65))}
    <rect x="29" y="91" width="302" height="11" rx="4" fill="#ffbd6b" stroke="${wood}" stroke-width="2.6"/>
    ${path('M34 94H325', 'none', '#ffecac', 2.5)}
    ${
      shop >= 1
        ? `${path('M99 96H260V118H99Z', dye[1], dye[2])}
      ${repeat(9, (i) => path('M' + (99 + i * 18) + ' 96h18v21a9 9 0 0 1 -18 0Z', i % 2 ? '#ffefcf' : dye[1], dye[2], 1.3))}
      ${path('M98 95H262M99 102H260', 'none', dye[0], 2)}
      ${path('M218 91V80L224 72V63H246V74L252 80V91Z', '#70bdae', wood, 2)}
      ${path('M224 65H245V72H224Z', '#426364', wood)}
      ${path('M228 68H234M238 68H241M224 86H245', 'none', '#ffe484', 2)}
      ${path('M225 75H244L248 80H221Z', '#ffd491', wood)}
      ${repeat(5, (i) => circle(226 + i * 4, 77.5, 1.28, wood))}`
        : plant(244, 91, 0.81, '#fff6cf', dye[0])
    }
    ${shopCat()}${plant(99, 92, 1.3, '#ff7181', dye[0])}
    ${plant(277, 92, shop >= 2 ? 1.45 : 1.04, '#ffab59', '#78c9c1')}
    ${plant(23, 131, 1.57, '#ea819f', '#85bb99') + plant(61, 132, 1.26, '#fff5a8')}
    ${plant(340, 131, 1.68, '#ff7786') + plant(304, 132, 1.34, '#d0aeeb', '#fff0c6')}
    ${shop >= 3 ? plant(79, 132, 1.26, '#ff6f80', '#ed975f') + plant(282, 134, 1.12, '#ffda58') : ''}
  </svg>`.replaceAll('atelier-', key)
}

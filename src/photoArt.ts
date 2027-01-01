import { portrait } from './atelier.ts'
import { blossom } from './art.ts'
import { bouquets, crops, pairName } from './engine.ts'
import { pairs, photos } from './commissions.ts'

const place = (x: number, y: number, size: number, art: string) =>
  `<g transform="translate(${x} ${y}) scale(${size})">${art}</g>`

// A group portrait uses two rows. A pair poses behind the flowers they ordered.
export function photograph(id: number | number[]) {
  const shot = typeof id === 'number' ? photos[id] : undefined
  const pair = shot && pairs[shot.pair]
  const label = shot ? pairName(shot.pair) + ' · ' + shot.name : '여덟 이웃의 단체 사진'
  const stems = (index: number) =>
    photos[index].needs.flatMap(({ id }) =>
      id < crops.length ? [id] : bouquets[id - crops.length].needs.map((n) => n.id),
    )
  const blooms = Array.isArray(id) ? id.flatMap((index) => stems(index).slice(0, 3)) : stems(id)
  const night = Array.isArray(id) || id % 2 === 1
  const [sky, hills, lake, sun] = night
    ? ['#514b8e', '#8164a1', '#687fbc', '#fff6c0']
    : ['#99ddf3', '#81c7a0', '#69c6cb', '#ffed85']
  const people = pair
    ? place(39, 22, 1.55, portrait(pair.left, false)) +
      place(157, 22, 1.55, portrait(pair.right, false))
    : [0, 1, 3, 2].map((person, i) => place(76 * i + 13, 7, 1, portrait(person, false))).join('') +
      '<path d="M0 86H320V108H0Z" fill="#cc824b" stroke="#995337" stroke-width="3"/><path d="M0 90H320" stroke="#ffda82" stroke-width="4"/>' +
      [4, 5, 6, 7].map((person, i) => place(76 * i - 2, 74, 1, portrait(person, false))).join('')
  const garland = Array.from({ length: 15 }, (_, i) =>
    place(
      23 * i,
      145 + Math.sin((i * Math.PI) / 14) * 22 - 4 * (i % 2),
      i % 2 ? 0.95 : 0.78,
      `<path d="M0 17Q-28 13-25-18Q-8-15 0 9Q9-21 28-18Q23 15 0 17" fill="#368254"/>
      ${blossom(blooms[i % blooms.length])}`,
    ),
  ).join('')
  const flags = Array.from(
    { length: 14 },
    (_, i) =>
      `<path d="M${i * 24} ${Math.sin((i * Math.PI) / 13) * 14 - 5}l9 17 11-17Z" fill="${['#ff8473', '#fff3ba', '#ffbf56', '#9be6c1'][i % 4]}"/>`,
  ).join('')
  return `<svg class="photo" viewBox="0 0 320 180" role="img" aria-label="${label}" stroke-linecap="round" stroke-linejoin="round">
    <rect width="320" height="180" fill="${sky}"/>
    <circle cx="${night ? 276 : 42}" cy="47" r="22" fill="${sun}"/>
    <path d="M0 64Q27 39 48 61T115 61L320 75V100H0" fill="#ffeddd" opacity=".55"/>
    <path d="M0 85Q24 44 122 95Q266 46 320 65V120H0Z" fill="${hills}"/>
    <path d="M0 95H320V152H0Z" fill="${lake}"/>
    <path d="M7 101h25m-19 9h7m222-7h37m5 7h15m-22 10h13" stroke="#fff9c0" stroke-width="3"/>
    <path d="M0 120Q127 104 320 129V180H0Z" fill="#78983c"/>
    <path d="M17 53l3 8 6 2-6 2-3 8-2-8-6-2 6-2ZM298 66l3 9 6 2-6 2-3 9-3-9-7-2 7-2ZM70 24l3 8 6 2-6 2-3 8-2-8-6-2 6-2Z" fill="#fffbd3"/>
    ${people}${flags}
    <path d="M0 136Q170 171 320 136V180H0" fill="#427446"/>${garland}
  </svg>`
}

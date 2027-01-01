import { blossom } from './art.ts'
import { bouquets, crops } from './engine.ts'
import { neighbors } from './letters.ts'

// Each keepsake is a miniature from the customer's card, also used on the lawn.
const bloom = (id: number, x: number, y: number, s: number) =>
  `<g stroke="none" transform="translate(${x} ${y}) scale(${s})">${blossom(id)}</g>`
const gifts = [
  `<ellipse cx="48" cy="75" rx="40" ry="7" fill="#ffe4ae"/>
  <path d="M67 44C100 31 97 67 64 62" fill="none" stroke-width="10"/>
  <path d="M67 44C100 31 97 67 64 62" fill="none" stroke="#fff3d6" stroke-width="5"/>
  <path d="M13 36H75Q76 76 45 76T13 36" fill="#ff9981"/>
  <path d="M17 40H68Q60 69 37 69Q20 66 17 40" fill="#fff7dd" stroke="none"/>
  <ellipse cx="44" cy="37" rx="31" ry="6" fill="#925838" stroke="#ffd17b" stroke-width="4"/>
  <path d="M41 40Q9 34 10 16Q37 14 41 40M44 40Q61 6 79 14Q78 39 44 40" fill="#89c84b" stroke="#487436"/>
  ${bloom(4, 29, 31, 0.57)}${bloom(0, 42, 18, 0.78)}${bloom(1, 58, 30, 0.66)}
  <path d="M42 61C20 48 39 44 42 52C47 41 65 49 42 61" fill="#ee6a63" stroke="none"/>`,
  `<path d="M44 50H56V82H44Z" fill="#bc7849"/><path d="M18 58V31Q18 12 38 12H64Q84 12 84 31V58Z" fill="#d64643"/>
  <path d="M19 58V30A19 18 0 1 1 57 30V58Z" fill="#ff816b"/>
  <path d="M23 34H52V27H23Z" fill="#6d3837"/><path d="M25 32L49 30L52 48L27 51Z" fill="#fff5d9"/>
  <path d="M26 33L39 41L49 31" stroke="#d49164" fill="none"/>
  <path d="M66 34V5H90L84 13L90 20H66" fill="#ffcf54"/>${bloom(0, 68, 42, 0.43)}`,
  `<path d="M24 80L49 6L76 80M50 44V77" fill="none" stroke-width="8"/>
  <path d="M24 80L49 6L76 80M50 44V77" fill="none" stroke-width="3" stroke="#eba154"/>
  <path d="M16 15H84V62H16Z" fill="#fff7cd"/>
  <path d="M21 20H79V55H21Z" stroke="none" fill="#ffac7a"/><circle cx="61" cy="34" r="10" fill="#fff07a" stroke="none"/>
  <path d="M21 37Q34 23 51 40L79 34V55H21" fill="#9268a5" stroke="none"/>
  <path d="M21 45Q39 57 79 38V55H21" fill="#5c6294" stroke="none"/>
  <path d="M12 59H88V66H12Z" fill="#ffce72"/>${bloom(9, 34, 43, 0.42)}${bloom(2, 24, 49, 0.46)}`,
  `<path d="M6 24Q30 19 50 31Q72 18 94 24V77Q72 69 50 81Q30 69 6 77Z" fill="#4ca589"/>
  <path d="M10 15Q32 10 50 25Q70 10 90 15V68Q68 63 50 75Q30 63 10 68Z" fill="#fff5ce"/>
  <path d="M50 25V74M16 52L40 55M16 59L35 61M59 31L82 26M59 39L82 34M59 47L76 42" stroke="#e0ac72"/>
  <path d="M69 52L76 51V80L72 75L69 81Z" fill="#ff816b" stroke="#c4574e"/>${bloom(1, 30, 35, 0.68)}`,
  `<path d="M42 59H58V82H42Z" fill="#be8051"/>
  <path d="M19 35L50 10L81 35V69H19Z" fill="#ffce74"/>
  <path d="M9 35L49 4L91 35L85 43L50 17L15 43Z" fill="#e96c58"/>
  <circle cx="50" cy="43" r="12" fill="#714032"/>
  <path d="M46 42Q55 30 61 44L69 47L60 50Q56 56 46 53Z" fill="#83c4dd" stroke-width="2"/>
  <circle cx="55" cy="44" r="2" stroke="none" fill="#33313d"/>
  <path d="M40 59H60" stroke-width="5"/>${bloom(10, 25, 61, 0.5)}`,
  `<path d="M48 61V6" stroke-width="5"/><path d="M49 6L74 10L49 17" fill="#ff725f"/>
  <path d="M43 14L13 52H43Z" fill="#fff4da"/><path d="M53 21Q75 32 83 54H53Z" fill="#ffca59"/>
  <path d="M5 56Q43 61 95 55L78 77H22Z" fill="#417fb0"/>
  <path d="M15 63L86 62" stroke="#fff5bb" stroke-width="4"/>
  <path d="M9 79Q21 70 34 79Q46 69 59 79Q71 70 90 78" stroke="#88e4e4" stroke-width="6" fill="none"/>
  ${bloom(13, 66, 46, 0.5)}`,
  `<path d="M46 38C44 -10 85 2 75 41M76 36C107 24 97 62 77 57" fill="none" stroke-width="10"/>
  <path d="M46 38C44 -10 85 2 75 41M76 36C107 24 97 62 77 57" fill="none" stroke="#ffe18b" stroke-width="5"/>
  <path d="M42 57L18 32L12 37L38 76" fill="#68cdb5"/><path d="M5 37L20 24L24 34L12 45Z" fill="#ffba58"/>
  <rect x="33" y="30" width="48" height="48" rx="8" fill="#53b49e"/>
  <path d="M36 42H78V63H36Z" stroke="none" fill="#93dfb3"/>
  ${bloom(0, 57, 53, 0.72)}`,
  `<path d="M27 80L50 43L73 80M50 50V80" stroke-width="6" fill="none"/>
  <path d="M21 24V16H32V24M55 23L60 13H74L79 23" fill="#f9d390"/>
  <rect x="9" y="22" width="82" height="43" rx="6" fill="#e79b50"/>
  <path d="M11 35H89V57H11Z" fill="#93523a" stroke="none"/>
  <circle cx="49" cy="46" r="21" fill="#fff3b5"/><circle cx="49" cy="46" r="15" fill="#365376"/>
  <circle cx="44" cy="41" r="6" fill="#94e4e9" stroke="none"/><circle cx="54" cy="51" r="3" fill="white" stroke="none"/>
  ${bloom(2, 80, 29, 0.51)}`,
]
const object = (id: number) =>
  `<g stroke="#70422f" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="50" cy="80" rx="42" ry="7" fill="#37482d" opacity=".24" stroke="none"/>${gifts[id]}
  </g>`

export const keepsake = (id: number) =>
  `<svg class="keepsake" aria-hidden="true" viewBox="0 0 100 88">${object(id)}</svg>`

// Morning, dusk, moonlight. The foreground flowers come from the actual order.
export function postcard(id: number, step: number) {
  const route = neighbors[id]
  const flowers = route.letters[step].needs.flatMap(({ id }) =>
    id < crops.length ? [id] : bouquets[id - crops.length].needs.map((n) => n.id),
  )
  const [sky, hills, bank, light] = [
    ['#91dbf5', '#70bbab', '#a8d65b', '#fff194'],
    ['#ffbba8', '#b57e9a', '#9db953', '#fff6a3'],
    ['#444e8c', '#546098', '#499280', '#fff9cf'],
  ][step]
  const border = (side: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const x = side ? 312 - i * 23 : 8 + i * 23
      const y = 87 + (i % 2) * 16 + i * 3
      return `<g transform="translate(${x} ${y})">
        <path d="M0 36Q-18 34-24 9Q-2 12 0 28Q10 6 25 5Q21 35 0 36" fill="#327c50"/>
        <path d="M-1 31L-19 14M1 30L20 11" stroke="#9dcc52" stroke-width="3"/>
        ${bloom(flowers[(i + side * 5) % flowers.length], 0, 0, i % 2 ? 0.82 : 0.66)}</g>`
    }).join('')
  return `<svg class="postcard" role="img" aria-label="${['아침', '노을', '달빛'][step]} 풍경 속 ${route.gift}" viewBox="0 0 320 122">
    <rect width="320" height="122" fill="${sky}"/>
    <circle cx="${[60, 255, 68][step]}" cy="${[28, 53, 31][step]}" r="21" fill="${light}"/>
    <path d="M0 43H91Q93 33 81 32Q75 19 63 25Q52 6 36 28Q16 24 14 37H0M249 30H320V19Q302 5 290 18Q271 9 264 23Q253 20 249 30" fill="#fffdf0" opacity="${step === 2 ? 0.22 : 0.8}"/>
    <path fill="${hills}" d="M0 53Q61 24 152 70Q240 48 320 45V104H0"/>
    <path fill="#83d4dd" d="M0 66H320V112H0"/>
    <path stroke="#fff6cb" stroke-width="3" stroke-linecap="round" d="M26 72h14m44 4h9m123 -2h26m7 -4h18M49 81h21"/>
    <path fill="${bank}" d="M0 88Q165 70 320 88V122H0"/>
    <path fill="#fff8c0" d="M96 8l3 8 6 2-6 2-3 8-2-8-6-2 6-2ZM222 27l3 9 6 2-6 2-3 8-2-8-6-2 6-2ZM238 9l1 5 5 2-5 2-1 5-2-5-4-2 4-2Z"/>
    <g transform="translate(105 9) scale(1.1)">${object(id)}</g>${border(0)}${border(1)}
  </svg>`
}

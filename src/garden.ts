// Original garden illustration, composed in a 400 × 480 space. Keep the beds clear.
let scene = 0
const roofs = [
  ['#ff9767', '#de6046', '#973936', '#813c34'],
  ['#73c7df', '#4195c4', '#36689b', '#33536f'],
  ['#d69be6', '#9573bf', '#775491', '#65426f'],
  ['#ffb3bd', '#ed7297', '#bb5376', '#853c5c'],
]
const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
const use = (key: string, x: number, y: number, scale = 1, color = '#fff8df', angle = 0) =>
  `<use href="#bhg-${key}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" color="${color}"/>`
const dot = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const gradient = (id: string, colors: string[]) =>
  `<linearGradient id="bhg-${id}" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const flowers = ['#fff9df', '#ffafc0', '#fff9df', '#ffd655', '#ff7a81', '#c1aaff']

function definitions(roof: string[], stage: number) {
  const skies = [
    ['#6bcbea', '#a4ebf1', '#fff6ce'],
    ['#63c5ed', '#bee7fa', '#fffdd6'],
    ['#6fbde8', '#8ce8e9', '#fffcdb'],
    ['#df8b98', '#ffc58d', '#fff6d9'],
    ['#635fba', '#b799df', '#ffe8bc'],
    ['#5873bb', '#b4cefa', '#fff0cf'],
  ]
  return `<defs>
  ${gradient('sky', skies[stage])}
  ${gradient('hill', ['#8ed4bc', '#b8e7b2'])}
  ${gradient('grass', ['#b5d965', '#caeb80', '#b8e77c', '#91ce68'])}
  ${gradient('canopy', stage === 3 ? ['#ffe881', '#faa556', '#b96645'] : stage >= 4 ? ['#bde890', '#51b9a3', '#2f8271'] : ['#c8e764', '#82c653', '#469453'])}
  ${gradient('cloud', ['#fffef3', '#edffff'])}
  ${gradient('stream', ['#94ece7', '#48c3c3'])}
  ${gradient('tiles', roof.slice(0, 3))}
  ${gradient('gold', ['#ffde70', '#ff9944'])}
  ${gradient('wall', ['#ffe1ae', '#fff6d6', '#ffd6a4'])}
  ${gradient('glass', ['#386468', '#69bbb2', '#ebefd0'])}
  ${gradient('pot', ['#ffaa6d', '#c36347'])}
  <g id="bhg-bloom">
    <path d="M-1 -1C-4 -7 4 -7 2 -1C7 -5 8 2 2 2C7 6 0 8 0 3C-2 9 -8 4 -3 1C-9 2 -6 -5 -1 -1" fill="currentColor" stroke="currentColor"/>
    ${dot(0, 0, 2, '#ed983d')}${dot(-0.4, -0.6, 1.5, '#ffdb47')}
  </g>
  <g id="bhg-fan">
    <path fill="#428555" d="M0 0Q-12 2 -15 -7Q-9 -8 -5 -4Q-11 -12 -4 -16Q1 -14 1 -6Q7 -19 12 -14Q14 -10 7 -5Q16 -10 17 -5Q12 2 0 0"/>
    <path fill="currentColor" d="M0 0Q-8 1 -14 -6Q-7 -6 -2 -2Q-7 -11 -4 -14Q-1 -12 0 -1Q4 -13 11 -13Q10 -9 3 -2Q11 -7 15 -5Q11 -1 0 0"/>
  </g>
  <g id="bhg-bush">
    <path fill="#3d9559" d="M-35 4Q-42 -12 -25 -12Q-27 -25 -11 -22Q-7 -31 6 -25Q19 -26 20 -15Q34 -16 36 -5Q43 5 26 8Q-12 14 -35 4"/>
    <path fill="url(#bhg-canopy)" d="M-36 -6Q-38 -18 -24 -17Q-24 -29 -9 -26Q-3 -36 8 -29Q22 -29 21 -17Q33 -18 36 -9Q32 0 18 -2Q12 7 2 1Q-8 8 -15 0Q-32 3 -36 -6"/>
    <path fill="#ddf577" d="M-35 -10Q-35 -19 -22 -16Q-22 -29 -8 -24Q-3 -35 7 -28Q-3 -28 -5 -19Q-15 -24 -18 -14Q-29 -16 -35 -10M10 -25Q19 -26 18 -16Q15 -22 10 -25"/>
    <path d="M-15 -9l3 2 3 -4m13 -1 3 1 2 -4m9 8 4 -3" fill="none" stroke="#cef16d" stroke-width="2.7"/>
  </g>
  <g id="bhg-bank">
    ${use('bush', 0, 0)}
    ${use('fan', -17, 8, 0.9, '#8cd454', -15)}${use('fan', 19, 7, 0.65, '#b4dc55')}
    ${repeat(7, (i) => use('bloom', [-26, -17, -7, 5, 14, 25, 2][i], [-8, -15, -4, -17, -6, -9, 4][i], i % 3 ? 0.66 : 0.95, flowers[i % 6], i * 37))}
  </g>
  <g id="bhg-cloud" fill="url(#bhg-cloud)">
    <path d="M-74 2Q-66 -8 -52 -6Q-45 -18 -32 -14C-31 -37 5 -42 13 -19Q29 -27 38 -11Q52 -11 55 -4Q70 -5 78 3Z"/>
    <path d="M-43 -5Q-32 -17 -21 -8Q1 -30 16 -9Q31 -13 39 -3Z" fill="#d2f7f6"/>
  </g>
  <g id="bhg-wild">
    <path d="M-6 1q0 -5 -4 -8q7 2 8 6q1 -8 6 -10q-2 6 -2 10q3 -4 8 -4l-5 6Z" fill="currentColor"/>
  </g>
  <g id="bhg-spruce">
    <path fill="#447960" d="M-2 -2l1 -19h3L3 0Z"/>
    <path fill="currentColor" d="M0 -55Q4 -42 10 -34l-5 1 9 13 -7 -1 10 13Q0 -2 -17 -8l9 -12 -6 2 9 -16 -6 2Z"/>
    <path fill="#c3e99e" opacity=".64" d="M0 -54L-3 -38 0 -41 -6 -26 -2 -28 -10 -11 -15 -9 -8 -20 -13 -19 -4 -35 -9 -33Z"/>
  </g>
  <g id="bhg-pot" stroke-width="1.3" stroke="#98513b">
    <path d="M-9 -14L-7 -1Q0 2 7 -1L9 -14Z" fill="url(#bhg-pot)"/>
    <rect x="-11" y="-17" width="22" height="6" rx="2.5" fill="#ffb977"/>
    <path d="M-5 -9l1 5" stroke="#ffcd88" stroke-width="2.6"/>
    <g stroke="none">${use('fan', 0, -15, 0.89, '#a6d34c')}${use('bloom', -7, -22, 0.87, '#fffde6')}${use('bloom', 2, -28, 1.1, '#ff8b9b')}${use('bloom', 7, -20, 0.77, '#ffe388')}</g>
  </g>
  <g id="bhg-wing"><path fill="#ffce50" stroke="#cc793e" d="M0 0Q-10 -13 -8 -3Q-8 0 -4 0Q-9 7 0 3Q8 7 4 0Q9 -1 8 -7Q6 -11 0 0"/><path d="M0 0v4" stroke="#934936" stroke-width="2"/></g>
  <path id="bhg-blade" d="M0 0V-21H5L3 -6H0" fill="#fff8dc" stroke="#bb7954" stroke-width="1"/>
  </defs>`
}

function orchard(x: number, y: number, scale: number, fruit: boolean) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse rx="42" ry="10" fill="#66a957"/>
    <path fill="#884f3a" stroke="#754833" stroke-width="2" d="M-22 2Q-8 -6 -9 -31Q-9 -49 -36 -61L-32 -66Q-21 -59 -12 -59L-19 -90L-8 -90L3 -52Q24 -64 33 -84L39 -80Q28 -56 9 -41Q4 -5 20 1L5 0L1 5L-8 0Z"/>
    <path fill="#cb804c" d="M-14 -3Q2 -20 -9 -49L-3 -45Q10 -53 24 -65L2 -41Q-5 -22 -1 -13Q-9 -12 -14 -3"/>
    ${use('bush', 16, -61, 1.47)}${use('bush', -22, -58, 1.28)}
    ${use('bush', 32, -78, 1.16)}${use('bush', -21, -80, 1.55)}
    ${use('bush', 7, -100, 1.12)}
    ${repeat(9, (i) =>
      fruit
        ? `<g transform="translate(${[-25, 9, 43, 24, -12, 29, 1, -36, 55][i]} ${[-72, -102, -85, -62, -90, -95, -58, -101, -76][i]})">
      <path d="M0 0l2 -7" stroke="#79472e" stroke-width="2"/>${dot(0, 0, 4.3, '#c64b3e')}${dot(-0.6, -1, 3.7, '#ff7550')}${dot(-1.7, -2, 1.1, '#ffdfa4')}</g>`
        : use('bloom', -40 + i * 12, -67 - ((i * 13) % 37), 0.62, '#fff1b3'),
    )}
    ${use('fan', -8, 5, 0.97, '#accd45')}${use('fan', 15, 6, 0.7, '#78be47', 10)}
  </g>`
}

function landscape(stage: number) {
  return `<path d="M0 0h400v149H0Z" fill="url(#bhg-sky)"/>
  <circle cx="280" cy="63" r="31" fill="#fff4a2" opacity=".22"/><circle cx="280" cy="63" r="22" fill="#fffad7" opacity=".72"/>
  ${stage >= 4 ? repeat(24, (i) => dot(8 + ((i * 107) % 385), 5 + ((i * 53) % 85), i % 3 === 0 ? 1.3 : 0.8, '#fff8cd')) : ''}
  ${use('cloud', 56, 80, 1.15)}${use('cloud', 181, 59, 0.56)}${use('cloud', 360, 84, 1)}
  <path d="M0 107Q45 80 75 103Q108 71 134 89L152 104Q175 96 196 102Q219 73 244 95Q275 70 312 105Q366 77 400 104V160H0Z" fill="#90d6d0"/>
  <path d="M35 121Q95 104 108 111Q142 81 178 107Q241 83 266 121Q323 92 355 107L400 100V157H0Z" fill="url(#bhg-hill)"/>
  <path d="M38 141Q101 82 192 130Q240 143 289 116Q363 91 413 127V179H0Z" fill="#9bd375"/>
  <path d="M21 129Q96 95 150 126Q80 113 42 143M250 134Q330 88 391 120Q339 105 263 140" fill="#c3ea90"/>
  ${repeat(13, (i) => use('spruce', 17 + i * 31, 137 + ((i * 7) % 15), 0.36 + (i % 5) * 0.08, i % 2 ? '#6ab591' : '#73b977'))}
  ${
    stage >= 1
      ? `<g transform="translate(312 104)">
  <path d="M-5 0H5L9 22H-9Z" fill="#fff4cf" stroke="#ce9a65"/>
  <path d="M-8 1Q0 -18 8 1Z" fill="#ca6146"/>
  <path d="M-3 22v-6a3 3 0 0 1 6 0v6" fill="#90745e"/>
  <g class="bhg-mill">${repeat(4, (i) => use('blade', 0, 0, 1, 'white', 90 * i + 15))}</g>${dot(0, 0, 2.6, '#d5824e')}</g>`
      : ''
  }
  ${stage >= 3 ? `<path d="M83 74q5 -1 7 3q1 -4 6 -5M96 81q4 -1 6 2q2 -3 5 -3M264 87q4 -1 7 3q2 -4 6 -4" fill="none" stroke="#498898" stroke-width="1.8"/>` : ''}
  <path d="M0 145Q97 127 188 143Q258 155 400 128V480H0Z" fill="#9cd971"/>
  <path d="M70 143C147 139 91 159 58 161S11 190 87 191Q85 218 -1 225L-1 166C8 143 149 151 70 143" fill="#e5e38a"/>
  <path d="M73 143C145 143 84 159 56 159S5 192 84 194Q58 217 -1 217L-1 169C3 148 156 150 73 143" fill="url(#bhg-stream)"/>
  <path stroke="#b8fff3" stroke-width="2" fill="none" d="M76 154l12 -1M55 167h14M25 184h8M16 199h13m4 4h5"/>
  ${use('spruce', 76, 163, 0.64, '#46986c')}${use('spruce', 94, 158, 0.77, '#61aa69')}
  ${use('spruce', 287, 153, 0.65, '#72b05a')}${use('spruce', 349, 162, 1.1, '#4f9960')}
  ${orchard(16, 183, 0.9, true)}${orchard(393, 169, 0.81, false)}
  ${stage >= 3 ? `<path d="M44 130v37m15 -37v37" stroke="#93583c" stroke-width="1.6"/><rect x="40" y="165" width="23" height="5" rx="1.5" fill="#f9bc67" stroke="#905739"/>` : ''}
  ${use('bush', 98, 184, 0.82)}${use('bank', 268, 187, 0.77)}
  <path d="M0 217Q64 193 193 193Q284 191 400 199V480H0Z" fill="url(#bhg-grass)"/>
  <path d="M0 222Q42 205 96 208Q278 197 406 212V202Q205 173 0 210Z" fill="#87b957"/>
  <g fill="#fff2c7" stroke="#c38b53" stroke-width="1.4">
  <path d="M-2 194Q61 182 145 185V192Q65 189 -2 202ZM249 186Q327 180 403 190V197Q328 188 249 193Z"/>
  ${repeat(20, (i) => {
    const x = i < 10 ? i * 14 : 269 + (i - 10) * 14,
      y = i < 10 ? Math.round(186 - i * 1.1) : Math.round(175 + (i - 10) * 0.76)
    return `<path d="M${x} ${y}l4 -4 4 4v25h-8Z"/><path d="M${x + 1} ${y + 20}h6v4h-6Z" fill="#e7c492" stroke="none"/>`
  })}
  </g>
  <path d="M88 227Q213 198 356 224Q237 211 145 229Q98 235 56 257ZM0 337Q156 272 300 301Q140 291 0 374ZM400 394Q284 431 194 402Q334 423 400 366Z" fill="#e2f59f" opacity=".48"/>
  <path d="M216 197Q214 206 264 210Q305 215 325 198L349 197Q344 216 299 220Q242 226 213 216Q199 214 189 234H158Q182 213 184 197Z" fill="#efd48a"/>
  <g fill="#ffebad" stroke="#d9ae72" stroke-width="1">
  <path d="M188 205l18 -2 7 3 -4 3 -22 1 -4 -3ZM175 217l11 -5 13 1 -1 4 -12 3 -12 1ZM219 211l11 -2 10 3 -2 3 -13 1 -6 -2ZM257 216l14 -3 9 3 -9 3h-11Z"/>
  </g>`
}

function cottage(shop: number, roof: string[]) {
  const edge = roof[3]
  return `<ellipse cx="196" cy="199" rx="93" ry="10" fill="#558442" opacity=".45"/>
  <path d="M124 200Q166 209 253 200L272 190L267 183L139 189Z" fill="#9f6b45"/>
  <path d="M128 198V135L178 89L228 132L259 134V191L226 199Z" fill="url(#bhg-wall)" stroke="#884730" stroke-width="2.6"/>
  <path d="M226 136L259 132V191L226 198Z" fill="#e2a36f" stroke="#8b4e39" stroke-width="2.5"/>
  <path d="M130 151V137L178 93L226 135V145L179 108Z" fill="#f3ba82"/>
  <path d="M228 134L258 131V149L227 156Z" fill="#ba754e"/>
  <path d="M133 196V136L178 94L223 135V197M178 97V120M132 136H224" fill="none" stroke="#ad6140" stroke-width="5"/>
  <path d="M234 154L250 152V175L234 178Z" fill="url(#bhg-glass)" stroke="#814635" stroke-width="3"/>
  <path d="M242 154v22M234 165l16 -2" stroke="#ffe4ae" stroke-width="2.5"/>
  <path d="M229 178L255 173V181L229 186Z" fill="#8f4c30"/>
  <g class="bhg-smoke" fill="#fff" opacity=".8">
    <path d="M228 92Q218 83 226 78Q229 75 234 77Q238 76 235 71Q230 66 235 63Q243 63 241 69Q247 78 235 81Q225 84 228 92"/>
  </g>
  <path d="M219 102V81H236V115Z" fill="#d57754" stroke="#854730" stroke-width="2"/>
  <path d="M221 84h5v17h-5Z" fill="#ffac75"/>
  <rect x="216" y="78" width="23" height="7" rx="2.5" fill="#ffdc99" stroke="#884837" stroke-width="2"/>
  <path d="M174 84L227 89Q241 99 269 127Q274 134 264 137L222 144Z" fill="${edge}" stroke="${edge}" stroke-width="3.4"/>
  <path d="M176 84L226 88Q242 103 269 129L224 135Z" fill="url(#bhg-tiles)" stroke="${edge}" stroke-width="2.5"/>
  <path d="M184 88L227 92M193 96L234 98M204 107L243 107M213 117L255 116M222 127L264 124" fill="none" stroke="#fff3c5" opacity=".44" stroke-width="2"/>
  <g fill="none" stroke="${roof[2]}" stroke-width="1.7">
  ${repeat(4, (i) => `<path transform="translate(${191 + i * 10} ${94 + i * 10}) rotate(${3 - i * 2})" d="M0 -2q7 6 11 0q7 6 11 0q7 6 11 0q7 6 10 -1"/>`)}
  </g>
  <path d="M119 145Q107 143 115 132L171 83Q177 78 184 83L237 133Q244 144 231 146L178 98Z" fill="url(#bhg-tiles)" stroke="${edge}" stroke-width="3"/>
  <path d="M116 135L174 85Q177 83 181 86L227 128" stroke="#ffe2aa" stroke-width="3" fill="none"/>
  <path d="M121 145L178 96L231 145" fill="none" stroke="#ffdea1" stroke-width="3"/>
  ${dot(178, 119, 14, '#994c36')}${dot(178, 119, 11.6, '#ffdc8b')}${dot(178, 119, 9.6, 'url(#bhg-glass)')}
  <path d="M168 119H188M178 109V129" stroke="#ffefbc" stroke-width="2.8"/>
  <rect x="139" y="147" width="48" height="39" rx="2" fill="url(#bhg-glass)" stroke="#8e4c35" stroke-width="3"/>
  <path d="M152 154v25M171 154v25M140 169h46" stroke="#ffe3ae" stroke-width="3.4"/>
  <path d="M156 164l8 -7m-7 10 11 -9m7 7 8 -6" stroke="#fffde6" stroke-width="2" opacity=".72"/>
  <path d="M137 142H188L196 157V162H128V157Z" fill="#98553f"/>
  ${repeat(7, (i) => `<path transform="translate(${136 + i * 7.5} 141)" d="M0 0H7.5l${(i - 3) * 2.5} 14v2a5 5 0 0 1 -10 0v-2Z" fill="${i % 2 ? '#fff4cf' : '#f37879'}" stroke="${i % 2 ? '#ffdfa1' : '#ce5553'}" stroke-width=".6"/>`)}
  <path d="M136 141h52M128 155h70" stroke="#fffbe4" stroke-width="1.6" opacity=".74"/>
  <path d="M195 196V158a12 12 0 0 1 24 0V196Z" fill="#518e7d" stroke="#864433" stroke-width="3"/>
  <path d="M199 174V159a8 8 0 0 1 16 0V174Z" fill="url(#bhg-glass)" stroke="#ffdb96" stroke-width="2"/>
  <path d="M207 151V173M200 162H215" stroke="#ffe5a8" stroke-width="1.7"/>
  <path d="M199 181H215V192H199Z" fill="#407767" stroke="#7eb29a" stroke-width="1.4"/>
  ${dot(214, 178, 2.5, '#693f2e')}${dot(213.5, 177.5, 1.8, '#ffce63')}
  <rect x="189" y="195" width="35" height="6" rx="2" fill="#e39759" stroke="#8b5136" stroke-width="2"/>
  <path d="M191 196H222" stroke="#ffde90" stroke-width="2"/>
  <path d="M136 180H189L185 190H140Z" fill="url(#bhg-pot)" stroke="#8e5035" stroke-width="1.8"/>
  ${repeat(4, (i) => use('fan', 143 + 13 * i, 181, 0.48, '#93cf53'))}
  ${repeat(7, (i) => use('bloom', 141 + 7 * i, 177 - (i % 2) * 2, 0.67, flowers[(i + 1) % 6], i * 31))}
  ${use('bank', 113, 200, 0.7)}${use('pot', 132, 205, 1.04)}
  ${use('pot', 238, 202, 1.05)}${use('pot', 254, 201, 0.69)}
  ${shop >= 1 ? `<g stroke="#895033" stroke-width="1.7"><path d="M262 140v11"/><rect x="257" y="150" width="10" height="12" rx="2" fill="url(#bhg-gold)"/><path d="M255 150l7 -6 7 6Z" fill="#996236"/></g>${use('pot', 152, 204, 0.74)}${use('pot', 267, 199, 0.99)}` : ''}
  ${shop >= 2 ? `<path d="M124 137Q138 151 153 132M200 131Q219 145 232 133" stroke="#47834b" stroke-width="5" fill="none"/>${repeat(10, (i) => use('bloom', i < 5 ? 125 + 6 * i : 203 + (i - 5) * 7, 136 + (i % 2) * 3, 0.8, flowers[i % 6], i * 45))}` : ''}
  ${shop >= 3 ? `<path d="M178 82V56" stroke="#945c34" stroke-width="3"/><path d="M179 57Q188 52 200 58L211 57L205 65L211 72Q208 74 198 71Q186 67 179 71Z" fill="#e76168" stroke="#a24943" stroke-width="1.4"/>${use('bloom', 191, 63, 0.85)}` : ''}`
}

function glassHouse(level: number) {
  return `<ellipse cx="338" cy="199" rx="45" ry="6" fill="#73b84a"/>
  ${
    !level
      ? `<g stroke="#8d5941" stroke-width="2.4">
    <path d="M307 195v-33l20 -16 23 14 20 -3v33l-19 6Z" fill="#f4ba70"/>
    <path d="M350 162v34M313 162v32M344 162v32M356 162v30M364 161v31" stroke="#c58a53"/>
    <path d="M302 162l21 -22h27l25 19 -22 7 -24 -17 -22 18Z" fill="#81b690"/>
    <path d="M353 165l-26 -20 -23 19M333 145h20" fill="none" stroke="#d4f4b7"/>
    <rect x="319" y="169" width="19" height="26" rx="2" fill="#b7774d"/>
    <path d="M320 172l16 20m0 -20 -16 20" stroke="#ffdd8a"/>
    </g>`
      : `<path d="M300 196V158L328 132H357L378 156V191L361 198Z" fill="url(#bhg-glass)" stroke="#437667" stroke-width="3.2"/>
    <path d="M300 158L328 132H357L378 156Z" fill="#a5f2ee"/>
    <path d="M301 186H359L378 180V191L360 198H300Z" fill="#be8162"/>
    <path d="M303 161l16 -3 23 -22h-6L303 168l12 -5 -12 10ZM323 174l31 -30 5 6 -30 30ZM354 172l14 -15 5 1 -17 19Z" fill="#fffdeb" opacity=".58"/>
    ${repeat(4, (i) => use('fan', 311 + i * 17, 189, 0.59, '#b9d848'))}
    ${repeat(6, (i) => use('bloom', 307 + i * 12, 182 - (i % 2) * 5, 0.74, flowers[(i + 2) % 6]))}
    <path d="M301 190H360L378 185M328 133V160M301 158H359L378 156M316 158V197M343 158V197M360 197V158L328 132M340 132L370 157V193" fill="none" stroke="#fefbd8" stroke-width="3.2"/>
    <path d="M297 160L328 132H357L381 156M328 132L359 158M300 158V197H360L378 191V156M360 158V197" fill="none" stroke="#427465" stroke-width="3.1"/>
    <path d="M319 197V173a10 10 0 1 1 20 0V197Z" stroke="#416e5c" stroke-width="2.6" fill="#78bb9a"/>
    <path d="M323 182V174a6 6 0 1 1 12 0V182Z" stroke="#fff1bb" stroke-width="2" fill="url(#bhg-glass)"/>
    ${dot(335, 187, 1.7, '#ffcf68')}
    ${level >= 2 ? use('pot', 301, 201, 0.91) + use('pot', 351, 201, 0.86) : ''}
    ${level >= 3 ? `<path d="M300 157Q320 138 327 132Q342 151 357 155" fill="none" stroke="#539549" stroke-width="6"/>${repeat(8, (i) => use('bloom', 300 + i * 8, 134 + Math.abs(i - 3.5) * 6, 0.78, flowers[i % 6]))}` : ''}`
  }
  ${use('bank', 382, 205, 0.8)}${use('fan', 315, 201, 0.57, '#96c750')}`
}

function foreground(stage: number) {
  return `<path fill="#94c65d" d="M0 201Q52 203 74 238Q4 223 21 324Q44 380 0 386ZM400 215Q367 211 354 234Q402 234 385 296Q358 327 400 349ZM0 435Q56 416 92 480H0ZM400 426Q376 448 272 480H400Z"/>
  ${repeat(40, (i) => {
    const x = i % 2 ? (i * 13) % 39 : 400 - ((i * 17) % 36)
    return use('wild', x, 228 + ((i * 31) % 231), 0.36 + (i % 7) * 0.08, i % 3 ? '#84c758' : '#e5f38a')
  })}
  ${repeat(52, (i) => `<ellipse cx="${(19 + i * 59) % 399}" cy="${221 + ((i * 31) % 235)}" rx="${2 + (i % 5)}" ry="1.5" fill="${i % 2 ? '#dcf390' : '#9bd566'}"/>`)}
  ${use('bank', 19, 225, 1.03)}${use('bush', -15, 240, 1.14)}
  ${use('bank', 65, 215, 0.7)}${use('bank', 403, 235, 1.08)}
  ${repeat(18, (i) => use('bloom', i % 2 === 0 ? 12 + ((i * 17) % 21) : 391 - ((i * 23) % 25), 244 + ((i * 49) % 211), 0.4 + (i % 4) * 0.11, flowers[(i + stage) % 6], i * 36))}
  ${use('bank', -15, 346, 1)}${use('bank', 410, 364, 0.86)}
  ${use('bank', 388, 459, 0.95)}${use('bush', 338, 488, 1.03)}
  ${use('bush', 8, 459, 1.08)}${use('bank', 54, 484, 1.07)}
  ${repeat(5, (i) => use('fan', i * 31 - 7, 485, 1.33 - i * 0.12, i % 2 ? '#88cf5c' : '#c6ec66', i * 9 - 31) + use('fan', 400 - i * 27, 484, 1.45 - i * 0.14, i % 2 ? '#c1e956' : '#77ca54', 33 - i * 12))}
  ${repeat(10, (i) => use('bloom', i < 5 ? i * 20 + 6 : 394 - (i - 5) * 20, 451 + (i % 5) * 6 + (i % 2) * 8, 1.22 - (i % 3) * 0.18, flowers[(i + 2) % 6], 11 * i))}
  <g class="bhg-fly">${use('wing', 41, 351, 0.75, 'white', 15)}</g>
  ${stage > 0 ? `<g class="bhg-fly">${use('wing', 68, 139, 0.66, 'white', -20)}</g>${use('pot', 83, 217, 0.86)}${use('pot', 287, 207, 0.9)}` : ''}
  ${
    stage >= 4
      ? `<path d="M61 111Q110 143 151 106M249 110Q293 148 355 98" stroke="#9b7246" fill="none" stroke-width="1.4"/>
    ${repeat(16, (i) => {
      const n = i % 8,
        x = i < 8 ? 62 + n * 11 : 256 + n * 12
      const y = i < 8 ? 127 - (n - 4) ** 2 : 128 - (n - 3.4) ** 2
      return `<path d="M${x} ${y}l5 10 5 -10Z" transform="rotate(${(3 - n) * 9} ${x} ${y})" fill="${flowers[(i + 1) % 6]}"/>`
    })}`
      : ''
  }
  ${
    stage >= 5
      ? `<g class="bhg-fly">${use('wing', 359, 126, 0.79, 'white', 30)}${use('wing', 28, 277, 0.67, 'white', -16)}</g>
    ${repeat(10, (i) => use('bloom', i % 2 ? 385 - ((i * 13) % 32) : 11 + ((i * 19) % 29), 85 + ((i * 11) % 44), 0.96, '#fff1d2', i * 26))}`
      : ''
  }`
}

export function garden(stage: number, shop: number, greenhouse: number, decor: number): string {
  const roof = roofs[decor] ?? roofs[0]
  const prefix = `bhg${++scene}-`
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="100%" height="100%" viewBox="0 0 400 480" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
    <style>
      @keyframes bhg-drift {0%{opacity:0;transform:translate(0,5px) scale(1)}35%{opacity:.82}100%{opacity:0;transform:translate(7px,-12px) scale(1.2)}}
      @keyframes bhg-glide {0%,100%{transform:translate(0,0)}50%{transform:translate(12px,-8px)}75%{transform:translate(-3px,-5px)}}
      @keyframes bhg-spin {to{transform:rotate(360deg)}}
      @media (prefers-reduced-motion:no-preference) {
        .bhg-smoke{transform-origin:228px 89px;animation:bhg-drift 4s infinite}
        .bhg-fly{animation:bhg-glide 5s ease-in-out infinite}
        .bhg-mill{animation:bhg-spin 17s linear infinite}
      }
    </style>
    ${definitions(roof, stage)}${landscape(stage)}${glassHouse(greenhouse)}${cottage(shop, roof)}${foreground(stage)}
  </svg>`.replaceAll('bhg-', prefix)
}

import { offlineAction, showOffline } from './offline.ts'
import { sound } from './sound.ts'
import type { Cue } from './samples.ts'
import './style.css'
import './showcase.css'
import './lab.css'
import './shelf.css'
import { canStudy, currentCross, pattern } from './research.ts'
import { briefs, emptyDraft } from './exhibition.ts'
import {
  act,
  gameForPlay,
  gameForSave,
  newGame,
  validGame,
  commission,
  eventInfo,
  neighborOrder,
  received,
  type Action,
} from './engine.ts'
import { neighbors } from './letters.ts'
import { onShelf, shelfArt, shelfNeighbor } from './shelf.ts'
import { nextStep } from './planner.ts'
import { basketQuote, exchangeDone, exchanges } from './exchange.ts'
import { atRisk, plantOrder, batchQuote, seedBudget, requirements } from './planting.ts'
import { invited, pairs } from './commissions.ts'
import { flower } from './art.ts'
import { garden } from './garden.ts'
import {
  MockBillingProvider,
  MockRewardedAd,
  adValue,
  newMarket,
  validMarket,
  grant,
  equip,
  products,
} from './market.ts'
import { Vault, advance } from './vault.ts'
import {
  batchHarvestLabel, current, forecastMarkup, groups, home, orderAssist,
  panel, plot, plotState, type Profile, type View,
} from './views.ts'

const $ = (id: string) => document.getElementById(id)!
const previousHtml = new WeakMap<HTMLElement, string>()
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const make = (): Profile => ({
  game: newGame(),
  market: newMarket(),
  guide: 0,
  motion: !reducedMotion.matches,
  vibrate: false,
  pin: 'deliver',
  lights: 0,
})
function valid(x: unknown): x is Profile {
  const d = x as Profile
  return (
    !!d &&
    validGame(d.game) &&
    validMarket(d.market) &&
    (typeof d.pin === 'object'
      ? !!d.pin && !!commission(d.game, d.pin.photo)
      : typeof d.pin === 'number'
        ? !!neighborOrder(d.game, d.pin)
        : ['daily', 'extra', 'deliver'].includes(d.pin)) &&
    typeof d.vibrate === 'boolean' &&
    typeof d.motion === 'boolean' &&
    [0, 1, 2].includes(d.lights) &&
    (!d.lights || d.game.orders === 36) &&
    Number.isInteger(d.guide) &&
    d.guide >= 0 &&
    d.guide <= 5
  )
}
const key = 'bloom-haven.v1'
let storage: Storage | null = null
try {
  storage = window.localStorage
} catch {}
const vault = new Vault(storage, key, valid),
  billing = new MockBillingProvider(),
  ad = new MockRewardedAd()
let v: View,
  active = false,
  temporary = false,
  hold: (() => void) | undefined,
  requesting = false
let perf = 0,
  lastSave = 0,
  lastGarden = '',
  lastShelf = '',
  lastEvent = '',
  ticket: ReturnType<typeof ad.prepare> | undefined
let hideToast = 0
function toast(msg: string) {
  clearTimeout(hideToast)
  $('toast').textContent = msg
  $('toast').className = 'show'
  hideToast = window.setTimeout(() => ($('toast').className = ''), 1900)
}
type PickedFlower = { bed: number; crop: number }
function liftFlower({ bed, crop }: PickedFlower) {
  const r = $('bed' + bed).getBoundingClientRect()
  const bloom = document.createElement('span')
  bloom.className = 'picked'
  bloom.innerHTML = flower(crop)
  bloom.style.left = r.left + r.width / 2 + 'px'
  bloom.style.top = r.top + r.height * 0.44 + 'px'
  bloom.style.width = Math.min(50, r.width * 0.5, r.height * 0.65) + 'px'
  $('fx').append(bloom)
  const lift = bloom.animate(
    [
      { transform: 'scale(.9)' },
      { transform: 'translateY(-12px) rotate(-9deg)', opacity: 1, offset: 0.42 },
      { transform: 'translateY(-30px) rotate(8deg) scale(.7)', opacity: 0 },
    ],
    { duration: 520, easing: 'ease-out' },
  )
  lift.onfinish = () => bloom.remove()
}
function effects(target: HTMLElement, water: boolean, celebrate: boolean, picked: PickedFlower[]) {
  if (v.data.vibrate && navigator.vibrate) navigator.vibrate(celebrate ? 55 : 14)
  if (!v.data.motion || reducedMotion.matches) return
  if (picked.length && !v.page) {
    picked.forEach(liftFlower)
    return
  }
  const b = target.getBoundingClientRect()
  const x = celebrate ? innerWidth / 2 : b.left + b.width / 2
  const y = celebrate ? innerHeight / 2 : b.top + b.height / 2
  for (let i = 0; i < (celebrate ? 30 : 8); i++) {
    const p = document.createElement('i')
    p.className = water ? 'drip' : 'petal'
    p.style.cssText =
      'left:' +
      x +
      'px;top:' +
      y +
      'px;background:' +
      (water ? '#7bdeff' : ['#fff190', '#ffa5ae', '#ffe477', '#fffce4'][i % 4])
    $('fx').append(p)
    const dx = (Math.random() - 0.5) * (celebrate ? 410 : 124)
    const dy = celebrate ? 156 : 44
    const anim = p.animate(
      [
        { transform: 'translate(0,0)' },
        {
          transform: 'translate(' + dx * 0.55 + 'px,-' + (Math.random() * dy + 26) + 'px) rotate(90deg)',
          opacity: 1,
          offset: 0.48,
        },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(250deg)', opacity: 0 },
      ],
      { duration: celebrate ? 1400 : 610, easing: 'ease-out' },
    )
    anim.onfinish = () => p.remove()
  }
}
let opener: HTMLElement | null = null
function set(id: string, html: string) {
  const el = $(id)
  if (previousHtml.get(el) !== html) {
    const restore = opener && el.contains(opener)
    const focused = document.activeElement as HTMLElement | null
    const cmd = restore ? opener?.dataset.cmd : el.contains(focused) && focused?.dataset.cmd
    el.innerHTML = html
    if (cmd) {
      const next =
        el.querySelector<HTMLElement>('[data-cmd="' + cmd + '"]') ??
        el.querySelector<HTMLElement>('.next, .collection')
      if (restore) opener = next
      else next?.focus({ preventScroll: true })
    }
    previousHtml.set(el, html)
  }
}
function drawPlots() {
  const g = v.data.game,
    grid = $('plots')
  if (grid.children.length !== g.plots.length) {
    grid.className = 'size' + g.plots.length
    grid.replaceChildren(
      ...g.plots.map((_, i) => Object.assign(document.createElement('div'), { id: 'bed' + i })),
    )
  }
  g.plots.forEach((_, i) => {
    const bed = $('bed' + i)
    const view = plotState(g, v.c.now, i)
    const state = view.crop + '|' + view.phase
    if (bed.dataset.state !== state) {
      const focused = bed.contains(document.activeElement)
      bed.innerHTML = plot(i, view)
      if (focused) bed.querySelector('button')?.focus({ preventScroll: true })
      bed.dataset.state = state
    } else if (view.seconds) {
      // Keep the touch target and swaying stems intact between phase changes.
      const timer = bed.querySelector('small')!
      const label = view.seconds + '초'
      if (timer.textContent !== label) timer.textContent = label
    }
  })
}
function display(refreshPanel = true, keep = false) {
  const focused = document.activeElement as HTMLElement | null
  const wasOpen = !$('shade').hidden
  if (!wasOpen && v.page) opener = focused
  const d = v.data,
    g = d.game
  document.body.classList.toggle('still', !d.motion)
  const scene = [g.stage, g.shop, g.greenhouse, d.market.decor, d.lights].join(',')
  if (lastGarden !== scene) {
    lastGarden = scene
    lastShelf = ''
    $('landscape').innerHTML =
      garden(g.stage, g.shop, g.greenhouse, d.market.decor) +
      '<div class="lawnShelf" id="gardenShelf"></div>' +
      (d.lights === 1
        ? '<div class="lights">' +
          '<svg viewBox="0 0 36 34" aria-hidden="true"><path stroke="#b26d2b" stroke-width="2" fill="#ffe368" d="M18 16C-2-17-5 18 9 19C-2 28 15 36 18 21C20 36 38 28 27 19C41 18 38-17 18 16Z"/><path d="M17 19L7 10L13 20ZM19 19L29 10L23 20Z" fill="#fffad4"/><path d="M18 14V23" stroke="#995238" stroke-width="3" stroke-linecap="round"/></svg>'.repeat(
            3,
          ) +
          '</div>'
        : '')
  }
  // Swapping a decoration should not rebuild the village or restart its animations.
  const shelf = [g.keepsake, g.potted, g.framed?.id, g.framed?.step].join(',')
  if (lastShelf !== shelf) {
    lastShelf = shelf
    $('gardenShelf').innerHTML = onShelf(g) ? shelfArt(g) : ''
  }
  const h = home(v)
  for (const k of ['hud', 'nav', 'guide', 'places', 'work'] as const) set(k, h[k])
  drawPlots()
  $('home').inert = !!v.page
  $('shade').hidden = !v.page
  if (refreshPanel) {
    const sheet = document.querySelector('.sheet')
    const y = keep && sheet ? sheet.scrollTop : 0
    if (v.page) {
      $('panel').innerHTML = panel(v)
      document.querySelector('.sheet')!.scrollTop = y
      if (v.page === 'offline' || v.page === 'settings')
        showOffline(!temporary && eventInfo(g, v.c.now).status !== 'active')
      const before = keep && focused?.dataset.cmd
      const same = before && $('panel').querySelector<HTMLElement>('[data-cmd="' + before + '"]:enabled')
      const destination = same || $('title')
      destination.focus({ preventScroll: true })
    } else {
      $('panel').replaceChildren()
      if (wasOpen) opener?.focus({ preventScroll: true })
      opener = null
    }
  }
}
function sync() {
  const t = performance.now()
  advance(v.c, Date.now(), t - perf)
  perf = t
}
function conflict() {
  active = false
  sound.sync(false)
  if (hold) hold()
  hold = undefined
  v.page = 'locked'
  display()
}
function save() {
  if (temporary || !active) return true
  const status = vault.save({ ...v.data, game: gameForSave(v.data.game) }, v.c)
  lastSave = performance.now()
  if (status === 'conflict') {
    conflict()
    return false
  }
  if (status === 'unavailable') {
    temporary = true
    v.status = '저장 불가 · 임시 플레이'
    if (v.page === 'offline' || v.page === 'settings') display(true, true)
    toast('저장 공간을 확인하세요. 현재 진행은 이 탭에만 남아요.')
  }
  return true
}
function resume() {
  if (!temporary) {
    const s = vault.load(make, Date.now())
    s.data.game = gameForPlay(s.data.game)
    temporary = ['corrupt', 'unavailable'].includes(s.status)
    const status =
      s.status === 'corrupt' ? '저장 손상 · 임시 플레이' : temporary ? '저장 불가 · 임시 플레이' : ''
    const old = v?.page
    const page = s.clock.pending
      ? 'away'
      : old === 'locked' || old === 'confirm' || old === 'reserve' || old === 'away'
        ? ''
        : old || ''
    v = { data: s.data, c: s.clock, page, focus: v?.focus ?? 0, step: v?.step, exchangeDraft: v?.exchangeDraft, status }
    if (s.status === 'recovered') toast('백업에서 저장 기록을 복구했어요.')
    if (temporary) toast(status + ' · 기존 저장은 덮어쓰지 않아요.')
  } else if (v.page === 'locked') v.page = ''
  perf = lastSave = performance.now()
  active = true
  if (save()) {
    sound.sync(true)
    display()
  }
}
function wake() {
  if (document.hidden || active || requesting) return
  if (!navigator.locks || temporary || !storage) {
    resume()
    return
  }
  requesting = true
  void navigator.locks
    .request(key, { ifAvailable: true }, async (lock) => {
      requesting = false
      if (document.hidden) return
      if (!lock) {
        if (!v)
          v = {
            data: make(),
            c: new Vault(null, key, valid).load(make, Date.now()).clock,
            status: '',
            page: '',
            focus: 0,
          }
        conflict()
        return
      }
      const untilHidden = new Promise<void>((resolve) => {
        hold = resolve
      })
      resume()
      await untilHidden
    })
    .catch(() => {
      requesting = false
      if (!document.hidden && !active) resume()
    })
}
function sleep() {
  sound.sync(false)
  if (active) {
    sync()
    save()
  }
  active = false
  hold?.()
  hold = undefined
}
document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()))
window.addEventListener('pagehide', sleep)
window.addEventListener('pageshow', wake)
window.addEventListener('storage', (e) => {
  if (sound.onStorage(e.key) && active && v.page === 'settings') display(true, true)
})
// Start decoding on touch-down. The click also handles keyboard input and interruption recovery.
document.addEventListener('pointerdown', () => sound.unlock(), { passive: true })

function interact(cmd: string, target: HTMLElement) {
  if (cmd === 'retry') {
    wake()
    return
  }
  if (!active) return
  const priorDay = v.c.day
  sync()
  if (
    v.data.pin === 'daily' &&
    priorDay !== v.c.day &&
    (cmd.startsWith('daily:') || target.closest('.next, .assist'))
  ) {
    display(true, true)
    toast('오늘의 주문이 바뀌었어요. 수량을 다시 확인해 주세요.')
    return
  }
  const [op, arg, index] = cmd.split(':'),
    id = Number(arg)
  const d = v.data,
    g = d.game,
    m = d.market,
    c = v.c,
    old = v.page
  const run = (a: Action) => act(g, a, c.now, c.day)
  const picked: PickedFlower[] = []
  let clip: Cue | undefined
  let scroll: number | undefined
  let message = '',
    party = false,
    wet = false,
    dirty = true,
    particles = true
  switch (op) {
    case 'open':
      if (arg === 'frames') v.focus = g.framed?.id ?? 0
      if (arg === 'batch' && old !== 'batch') delete v.batchCount
      v.seedFromBatch = arg === 'seeds' && old === 'batch'
      v.page = arg
      dirty = particles = false
      break
    case 'close':
      v.page = old === 'seeds' && v.seedFromBatch ? 'batch' : ''
      v.seedFromBatch = false
      dirty = particles = false
      break
    case 'batchCount': {
      if (old !== 'batch') return
      const quote = batchQuote(g, v.batchCount)
      if (arg === 'max') delete v.batchCount
      else if (id === 1 || id === -1) v.batchCount = quote.ids.length + id
      else return
      dirty = particles = false
      break
    }
    case 'trial':
    case 'specimen':
      if (!g.stage || !canStudy(g.research?.album ?? [], id)) return
      v.focus = id
      v.page = op
      delete v.labTip
      dirty = particles = false
      break
    case 'clue':
    case 'root':
    case 'pollen':
    case 'rotate':
    case 'cross': {
      if (old !== 'trial' || !g.stage || !canStudy(g.research?.album ?? [], v.focus)) return
      const cross = { ...currentCross(g.research, v.focus) }
      particles = false
      if (op === 'clue') {
        v.labTip = v.labTip === 'clue' ? undefined : 'clue'
        dirty = false
      } else if (op === 'cross') {
        if (!pattern(cross).match) {
          v.labTip = 'miss'
          dirty = false
          break
        }
        const known = g.research?.album.some((x) => x.id === v.focus)
        message = run({ type: 'cross', cross })
        v.page = 'specimen'
        particles = party = !known
        clip = known ? 'care' : 'order'
      } else {
        if (op === 'rotate') cross.turn = (cross.turn + 1) % 6
        else cross[op] = id
        run({ type: 'study', cross })
        if (v.labTip === 'miss') delete v.labTip
        clip = 'care'
      }
      break
    }
    case 'design':
    case 'viewwork':
      if (g.orders !== 36 || !Number.isInteger(id) || !briefs[id]) return
      v.focus = id
      v.page = op === 'design' ? 'design' : 'exhibited'
      delete v.slot
      dirty = particles = false
      break
    case 'slot':
    case 'stem':
    case 'removeStem':
    case 'clearDraft':
    case 'restoreShown':
    case 'restoreBest': {
      if (old !== 'design') return
      const entry = g.exhibits?.find((e) => e.id === v.focus)
      let draft = entry?.draft.slice() ?? emptyDraft()
      const slot = v.slot
      particles = false
      if (op === 'slot') {
        if (!Number.isInteger(id) || id < 0 || id >= draft.length) return
        if (slot === undefined || slot === id || draft[slot] === null) {
          v.slot = slot === id ? undefined : id
          dirty = false
          break
        }
        const picked = draft[slot]
        draft[slot] = draft[id]
        draft[id] = picked
      } else if (op === 'stem') {
        const target = slot ?? draft.indexOf(null)
        if (target < 0) return
        draft[target] = id
      } else if (op === 'removeStem') {
        if (slot === undefined) return
        draft[slot] = null
      } else if (op === 'clearDraft') {
        draft.fill(null)
      } else {
        const saved = op === 'restoreShown' ? entry?.shown : entry?.best
        if (!saved) return
        draft = saved.slice()
      }
      run({ type: 'arrange', id: v.focus, draft })
      delete v.slot
      clip = 'care'
      break
    }
    case 'exhibit':
      if (old !== 'design') return
      run({ type: 'exhibit', id: v.focus })
      v.page = 'exhibited'
      party = true
      clip = 'order'
      break
    case 'recipe':
      v.focus = id
      v.page = 'recipe'
      dirty = particles = false
      break
    case 'pin':
      if (arg !== 'deliver' && arg !== 'daily' && arg !== 'extra') return
      d.pin = arg
      v.page = 'orders'
      particles = false
      break
    case 'pair':
    case 'print':
      if (g.orders !== 36 || !Number.isInteger(id)) return
      if (op === 'pair' ? !pairs[id] || !invited(g.photos ?? [], id) : !g.photos?.includes(id)) return
      v.focus = id
      v.page = op
      dirty = particles = false
      break
    case 'choose':
      if (!commission(g, id)) throw Error('사진첩에서 의뢰를 다시 골라 주세요.')
      d.pin = { photo: id }
      v.page = 'orders'
      particles = false
      break
    case 'photo':
      if (typeof d.pin !== 'object' || d.pin.photo !== id) throw Error('선택한 꽃다발을 확인해 주세요.')
      message = run({ type: 'photo', id })
      d.pin = 'deliver'
      v.focus = id
      v.page = 'print'
      party = true
      clip = 'order'
      break
    case 'route':
    case 'note':
      if (g.orders !== 36 || !Number.isInteger(id) || !neighbors[id]) return
      v.focus = id
      v.step = op === 'note' ? Number(index) : undefined
      v.page = op
      dirty = particles = false
      break
    case 'visit':
      if (!neighborOrder(g, id)) throw Error('이웃의 주문을 다시 확인해 주세요.')
      d.pin = id
      v.page = 'orders'
      particles = false
      break
    case 'post':
      if (d.pin !== id) throw Error('선택한 이웃의 주문을 확인해 주세요.')
      message = run({ type: 'post', id, step: Number(index) })
      if (!neighborOrder(g, id)) d.pin = 'deliver'
      v.focus = id
      v.step = received(g, id) - 1
      v.page = 'note'
      party = true
      clip = 'order'
      break
    case 'browse':
      if (old !== 'frames') return
      v.focus = shelfNeighbor(g, v.focus, id)
      dirty = particles = false
      break
    case 'pot':
    case 'frame':
    case 'display':
      message = op === 'frame'
        ? run({ type: 'frame', card: arg === 'off' ? null : { id, step: Number(index) } })
        : op === 'display' && arg === 'windmill'
          ? run({ type: 'display', id: 'windmill' })
          : run({ type: op, id: arg === 'off' ? null : id })
      if (old === 'pots' || old === 'frames' || old === 'gifts') {
        message = ''
        particles = false
        clip = 'care'
      } else v.page = ''
      break
    case 'offline':
      void offlineAction(arg, () => {
        if (!active || temporary || document.hidden || v.page !== 'offline') return false
        sync()
        return eventInfo(v.data.game, v.c.now).status !== 'active' && save() && !temporary
      })
      return
    case 'sound':
    case 'music':
      sound.toggle(op === 'sound' ? 'enabled' : 'music')
      display(true, true)
      return
    case 'vibrate':
      d.vibrate = !d.vibrate
      break
    case 'motion':
      d.motion = !d.motion
      particles = false
      break
    case 'select':
      message = run({ type: 'select', id })
      v.page = old === 'seeds' && v.seedFromBatch ? 'batch' : ''
      if (v.page === 'batch') delete v.batchCount
      v.seedFromBatch = false
      particles = false
      break
    case 'plan': {
      const o = current(g, c, d.pin)
      if (!o) throw Error('주문을 다시 확인해 주세요.')
      clip = 'plant'
      message = plantOrder(g, o.needs, c.now, c.day)
      v.page = ''
      if (d.guide === 2) d.guide = 3
      break
    }
    case 'plot':
    case 'tend':
    case 'quick':
    case 'many': {
      const beforeEvent = eventInfo(g, c.now).status
      const batch = op === 'quick' ? (arg === 'harvest' ? 0 : arg === 'water' ? 1 : -1) : id
      let ids: readonly number[]
      if (op === 'tend') {
        const order = current(g, c, d.pin)
        const step = order && nextStep(g, c.now, order.needs)
        // A bloom can open between rendering the care button and tapping it.
        if (!step || step.kind !== arg || !step.ids) {
          display()
          return
        }
        ids = step.ids
        v.page = ''
      } else if (op === 'plot') ids = [id]
      else if (op === 'many' && batch === 2) ids = batchQuote(g, v.batchCount).ids
      else ids = groups(g, c)[batch]
      if (!ids?.length) {
        if (op === 'many' && batch === 2 && seedBudget(g).empty)
          throw Error('코인이 부족해요. 데이지는 무료로 심을 수 있어요.')
        throw Error('해당하는 밭이 없어요.')
      }
      for (const i of ids) {
        const before = g.plots[i]
        wet = !!before && !before.ready
        message = run({ type: 'plot', id: i })
        clip = !before ? 'plant' : wet ? 'water' : g.plots[i] ? 'care' : 'pluck'
        if (before && !g.plots[i]) picked.push({ bed: i, crop: before.crop })
        if (!before && d.guide === 2) d.guide = 3
        else if (wet && d.guide === 3) d.guide = 4
        else if (before && !g.plots[i] && before.crop === 0 && d.guide === 0) d.guide = 1
        else if (before && !wet && d.guide === 4) d.guide = 5
      }
      if (op === 'tend' && ids.length > 1)
        message = ids.length + (wet ? '칸에 물을 줬어요' : '송이 수확 완료')
      if (op === 'many' || op === 'quick')
        message = ids.length + ['송이 수확 완료', '칸에 물을 줬어요', '칸에 심었어요'][batch]
      if (eventInfo(g, c.now).status === 'won' && beforeEvent !== 'won') {
        v.page = 'event'
        party = true
      }
      break
    }
    case 'daily':
      if (d.pin !== 'daily') return
      message = run({ type: 'daily', day: id, step: Number(index) })
      clip = 'order'
      break
    case 'deliver':
    case 'extra':
      message = run({ type: op })
      clip = 'order'
      if (op === 'deliver') {
        if (d.guide <= 1) d.guide = 2
        if (g.orders === 36) {
          v.page = 'win'
          party = true
        } else if (g.orders % 6 === 0) v.page = 'grow'
      }
      break
    case 'wrap':
    case 'craft':
    case 'sell': {
      const type = op === 'wrap' ? 'craft' : op
      const order = current(g, c, d.pin)
      const risk = order && atRisk(g, order.needs, type, id)
      if (risk?.length) {
        v.confirmStock = {
          type,
          id,
          risk,
          from: old,
          day: c.day,
          scroll: document.querySelector('.sheet')?.scrollTop ?? 0,
        }
        v.page = 'reserve'
        dirty = particles = false
        break
      }
      message = run({ type, id })
      break
    }
    case 'spend':
    case 'keep': {
      const pending = v.confirmStock
      if (old !== 'reserve' || !pending) return
      if (op === 'spend' && (d.pin !== 'daily' || pending.day === c.day)) {
        message = run({ type: pending.type, id: pending.id })
      } else {
        dirty = particles = false
        if (op === 'spend') message = '오늘의 주문이 바뀌었어요. 재고를 다시 확인해 주세요.'
      }
      scroll = pending.scroll
      v.page = pending.from
      break
    }
    case 'exchangePick':
      if (old !== 'exchange' || !Number.isInteger(id) || id < 0 || id > g.stage || !exchanges[id]) return
      if (v.exchangeDraft?.id !== id) v.exchangeDraft = { id, flowers: [] }
      v.page = 'exchangeDesign'
      dirty = particles = false
      break
    case 'exchangeAdd':
    case 'exchangeRemove':
    case 'exchangeClear':
    case 'exchangeDeliver': {
      const draft = v.exchangeDraft
      if (old !== 'exchangeDesign' || !draft || exchangeDone(g, draft.id)) return
      const b = exchanges[draft.id]
      if (op === 'exchangeAdd') {
        const flowers = [...draft.flowers, id]
        if (!basketQuote(g, draft.id, flowers) || flowers.filter(crop => crop === id).length > b.max) return
        draft.flowers = flowers
      } else if (op === 'exchangeRemove') {
        if (!Number.isInteger(id) || id < 0 || id >= draft.flowers.length) return
        draft.flowers.splice(id, 1)
      } else if (op === 'exchangeClear') draft.flowers = []
      else {
        const order = current(g, c, d.pin)
        const quote = basketQuote(g, draft.id, draft.flowers, order ? requirements(g, order.needs) : [])
        if (!quote?.ready) throw Error('교환 조건과 주문용 재고를 다시 확인해 주세요.')
        message = run({ type: 'exchange', id: draft.id, flowers: draft.flowers })
        scroll = 0
        party = true
        clip = 'order'
        break
      }
      dirty = particles = false
      break
    }
    case 'journalStart':
    case 'journalClaim':
    case 'journalCancel':
      if (old !== 'journal') return
      message = run({ type: op, id })
      party = op === 'journalClaim'
      particles = party
      if (party) clip = 'order'
      break
    case 'claim':
      message = run({ type: op, id })
      break
    case 'start':
      message = run({ type: op })
      run({ type: 'select', id: g.event!.crop })
      v.page = ''
      break
    case 'finish':
    case 'stage':
    case 'shop':
    case 'land':
    case 'greenhouse':
      message = run({ type: op })
      party = true
      if (op === 'stage') {
        v.page = 'unlock'
        d.pin = 'deliver'
      }
      break
    case 'roof':
      message = equip(m, g, id)
      v.page = ''
      break
    case 'lights':
      if (g.orders < 36 || (!d.lights && g.coins < 8000))
        throw Error('꽃 축제를 마치고 8,000코인을 모아 주세요.')
      if (!d.lights) g.coins -= 8000
      d.lights = d.lights === 1 ? 2 : 1
      v.page = ''
      break
    case 'collect':
      if (!c.pending) throw Error('이미 받은 보상이에요.')
      message = '오프라인 보상 · 코인 +' + c.pending
      g.coins += c.pending
      c.pending = 0
      v.page = ''
      break
    case 'buy':
    case 'ad':
      if (op === 'ad') ticket = ad.prepare(m, c.day)
      v.focus = op === 'ad' ? -1 : id
      v.page = 'confirm'
      dirty = particles = false
      break
    case 'success':
    case 'cancel':
    case 'failure':
      if (old !== 'confirm') return
      v.page = 'mock'
      if (v.focus < 0) {
        if (!ticket) throw Error('새 광고를 선택하세요.')
        ad.complete(m, g, c.day, ticket, op)
        ticket = undefined
        message = '보상으로 코인 ' + adValue + '개를 받았어요.'
      } else {
        const receipt = billing.buy(m, products[v.focus].sku, op)
        if (!save()) return
        message = grant(m, g, receipt) ? '모의 상품을 받았어요.' : '이미 받은 상품이에요.'
      }
      break
    case 'restore': {
      const n = billing.restore(m).filter((r) => grant(m, g, r)).length
      message = n ? '상품 ' + n + '건을 복원했어요.' : '새로 복원할 상품이 없어요.'
      break
    }
    default:
      return
  }
  if (v.page !== 'reserve') delete v.confirmStock
  if (dirty && !save()) return
  if (clip) sound.play(clip)
  if (message) toast(message)
  if (particles) effects(target, wet, party, picked)
  display(true, old === v.page)
  if (v.page && scroll !== undefined) document.querySelector('.sheet')!.scrollTop = scroll
}
document.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLElement>('[data-cmd]')
  if (!target && e.target !== $('shade')) return
  if (!v || (v.page === 'locked' && target?.dataset.cmd !== 'retry')) return
  if (v.page && target && !$('panel').contains(target)) return
  try {
    if (target?.dataset.cmd !== 'sound') sound.unlock()
    interact(target?.dataset.cmd || 'close', target || $('shade'))
  } catch (e) {
    toast((e as Error).message)
    display(true, true)
  }
})
document.addEventListener('keydown', (e) => {
  if (!v?.page) return
  if (e.key === 'Escape' && active) interact('close', $('panel'))
  if (e.key === 'Tab') {
    const controls = $('panel').querySelectorAll<HTMLButtonElement>('button:enabled:not([hidden])')
    const first = controls[0]
    const last = controls[controls.length - 1]
    const from = document.activeElement
    const wrap = e.shiftKey ? (from === first || from === $('title')) && last : from === last && first
    if (wrap) {
      e.preventDefault()
      wrap.focus()
    }
  }
})
setInterval(() => {
  if (!active || document.hidden) return
  const prior = v.c.day,
    warning = v.c.warning
  sync()
  if (performance.now() - lastSave >= 10000 && !save()) return
  const ev = eventInfo(v.data.game, v.c.now)
  const signature = ev.status === 'active' ? 'active/' + ev.seconds : ev.status
  const ripe = v.data.game.plots.some(
    (p, i) => p?.ready && p.ready <= v.c.now && $('bed' + i).querySelector('.growing'),
  )
  if (prior !== v.c.day || warning !== v.c.warning || signature !== lastEvent || ripe) {
    if (prior !== v.c.day && v.page === 'reserve' && v.data.pin === 'daily') {
      v.page = 'orders'
      delete v.confirmStock
    }
    const wasActive = lastEvent.startsWith('active')
    const expired = ev.status === 'failed' && lastEvent !== signature
    lastEvent = signature
    if (expired && wasActive && !v.page) v.page = 'event'
    // Replacing the scroll container mid-swipe cancels the gesture, even if
    // we restore scrollTop. Only redraw the sheet for a change of context.
    display(
      (v.page === 'event' && expired) ||
        (v.page === 'offline' && wasActive && ev.status !== 'active') ||
        prior !== v.c.day ||
        warning !== v.c.warning,
      true,
    )
    if (v.page === 'event' && ev.status === 'active') $('eventSeconds').textContent = String(ev.seconds)
    if (ripe && v.page === 'batch') {
      const harvest = $('panel').querySelector<HTMLButtonElement>('[data-cmd="many:0"]')!
      const [ready] = groups(v.data.game, v.c)
      harvest.textContent = batchHarvestLabel(ready.length)
      harvest.disabled = !ready.length
    }
    if (ripe && v.page === 'orders') {
      const order = current(v.data.game, v.c, v.data.pin)
      if (order) set('orderAssist', orderAssist(v, order))
    }
  } else drawPlots()
  if (v.page === 'batch') set('harvestForecast', forecastMarkup(v.data.game, v.c.now))
}, 200)
wake()

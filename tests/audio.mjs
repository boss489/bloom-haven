// Observe the production Web Audio graph in a disposable Chromium profile.
// The native decoder, sources, compressor, destination and game handlers all run.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { cuts } from '../src/samples.ts'

const url = 'http://127.0.0.1:5212/bloom-haven/'
const browser = await chromium.launch()
const errors = []
let taps = 0

function observe() {
  if (!window.AudioContext) return
  const qa = (window.qa = { starts: [], loops: [], voices: 0, max: 0, peak: 0, contexts: 0, decodes: 0 })
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    start.apply(this, args)
    if (this.loop) {
      const b = this.buffer
      let seam = 0
      for (let i = 0; i < b.numberOfChannels; i++) {
        const data = b.getChannelData(i)
        seam = Math.max(seam, Math.abs(data[0] - data.at(-1)))
      }
      qa.loops.push({ seconds: b.duration, channels: b.numberOfChannels, seam })
    } else {
      qa.starts.push([args[1], args[2], this.playbackRate.value])
      qa.max = Math.max(qa.max, ++qa.voices)
      this.addEventListener('ended', () => qa.voices--)
    }
  }
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args)
      qa.ctx = this
      qa.contexts++
    }
    async decodeAudioData(bytes) {
      const buffer = await super.decodeAudioData(bytes)
      qa.decodes++
      return buffer
    }
    createDynamicsCompressor() {
      const node = super.createDynamicsCompressor()
      const meter = this.createAnalyser()
      meter.fftSize = 4096
      node.connect(meter)
      const samples = new Float32Array(meter.fftSize)
      qa.level = () => {
        meter.getFloatTimeDomainData(samples)
        let peak = 0
        for (const s of samples) peak = Math.max(peak, Math.abs(s))
        return peak
      }
      const timer = setInterval(() => {
        if (this.state === 'closed') clearInterval(timer)
        else qa.peak = Math.max(qa.peak, qa.level())
      }, 20)
      return node
    }
  }
}

async function mobile() {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  })
  page.setDefaultTimeout(6000)
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) requests.push(r.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.addInitScript(observe)
  await page.goto(url)
  await page.locator('#bed0').waitFor()
  // The same action can be offered on the garden card and in the open sheet.
  const button = (cmd) =>
    page.locator(':is(#panel, #home:not([inert])) button[data-cmd="' + cmd + '"]:visible').first()
  const tap = async (...cmds) => {
    for (const cmd of cmds) {
      await button(cmd).tap()
      taps++
    }
  }
  const save = () => page.evaluate(() => JSON.parse(localStorage['bloom-haven.v1']).data)
  const shot = (name) =>
    page.screenshot({ path: 'test-results/audio/' + name + '.png', animations: 'disabled', scale: 'css' })
  return { page, tap, button, requests, save, shot }
}

async function garden() {
  const { page, tap, button, requests, save, shot } = await mobile()
  await shot('new')
  assert.equal(await page.evaluate(() => qa.contexts), 0)
  assert.deepEqual(requests, [])
  await tap('open:settings')
  await page.waitForFunction(() => qa.decodes === 2 && qa.loops.length && qa.level() > 0.001)
  const loops = await page.evaluate(() => qa.loops)
  assert.equal(loops.length, 1)
  assert.equal(loops[0].channels, 2)
  assert.ok(Math.abs(loops[0].seconds - 40) < 0.001 && loops[0].seam < 0.001)
  assert.deepEqual(requests.slice().sort(), ['gardenloop', 'petals'].map((n) => url + 'sound/' + n + '.mp3'))
  await shot('settings')
  await tap('music')
  await page.waitForFunction(() => qa.level() < 0.00001)
  await shot('effects-only')
  await tap('close')
  await page.evaluate(() => {
    qa.peak = 0
  })
  await tap('plot:0')
  await page.waitForFunction(() => qa.peak > 0.01)
  await tap('deliver', 'plot:3', 'plot:3')
  await page.waitForFunction(() => qa.voices < 3)
  await tap('plot:3')
  const starts = await page.evaluate(() => qa.starts)
  assert.deepEqual(starts.slice(0, 4), ['pluck', 'order', 'plant', 'water'].map((k) => [...cuts[k], 1]))
  assert.equal(starts.length, 5)
  assert.deepEqual(starts[4].slice(0, 2), cuts.water)
  assert.ok(starts[4][2] > 1)
  assert.equal((await save()).game.harvested[0], 1)
  await page.waitForFunction(() => !qa.voices)
  // Hammer the actual controls in one task, then deliver while tending sounds are still playing.
  await page.evaluate(() => {
    for (const cmd of ['plot:1', 'plot:2', ...Array(7).fill('plot:0'), 'deliver'])
      document.querySelector('button[data-cmd="' + cmd + '"]').click()
  })
  assert.equal((await save()).game.orders, 2)
  assert.deepEqual(await page.evaluate(() => qa.starts.at(-1)), [...cuts.order, 1])
  await page.waitForFunction(() => !qa.voices)
  const metrics = await page.evaluate(() => ({ max: qa.max, peak: qa.peak, voices: qa.voices }))
  assert.ok(metrics.max <= 6 && metrics.peak > 0.01 && metrics.peak < 1)
  await tap('open:settings', 'music')
  await page.waitForFunction(() => qa.level() > 0.001)
  await page.evaluate(() => qa.ctx.suspend())
  await tap('close')
  await page.waitForFunction(() => qa.ctx.state === 'running' && qa.level() > 0.001)
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
  await page.waitForFunction(() => qa.ctx.state === 'suspended')
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow')))
  await page.waitForFunction(() => qa.ctx.state === 'running' && qa.level() > 0.001)
  assert.equal(await page.evaluate(() => qa.loops.length), 1)
  await tap('open:settings', 'music', 'sound')
  await page.waitForFunction(() => qa.ctx.state === 'suspended')
  assert.ok(await button('music').isDisabled())
  await shot('mute')
  const data = await save()
  await page.reload()
  await tap('open:settings')
  assert.match(await button('sound').innerText(), /꺼짐/)
  assert.equal(await page.evaluate(() => qa.contexts), 0)
  assert.equal(requests.length, 2)
  assert.deepEqual(await save(), data)
  await tap('sound')
  await page.waitForFunction(() => qa.decodes === 1)
  assert.equal(requests.length, 3)
  assert.equal(requests.at(-1), url + 'sound/petals.mp3')
  assert.match(await button('music').innerText(), /꺼짐/)
  await tap('music', 'close')
  await page.waitForFunction(() => qa.loops.length === 1 && qa.level() > 0.001)
  await page.evaluate(() => qa.ctx.close())
  await tap('open:grow', 'shop', 'close')
  await page.waitForFunction(() => qa.contexts === 2 && qa.loops.length === 2 && qa.level() > 0.001)
  assert.equal(requests.length, 4)
  await shot('resumed')
  console.log('loop, mix, priority, mute, reload and context recovery', loops[0], metrics)
  await page.close()
}

async function slowDecode() {
  const { page, tap, save } = await mobile()
  const { promise, resolve } = Promise.withResolvers()
  await page.route('**/sound/petals.mp3', async (route) => {
    await promise
    await route.continue()
  })
  await tap('plot:0')
  assert.equal((await save()).game.stock[0], 1)
  await page.waitForTimeout(150)
  resolve()
  await page.waitForFunction(() => qa.decodes === 2)
  assert.deepEqual(await page.evaluate(() => qa.starts), [])
  await tap('deliver')
  assert.deepEqual(await page.evaluate(() => qa.starts), [[...cuts.order, 1]])
  await page.close()
  console.log('late cue discarded, next delivery audible')
}

async function recoverDecode() {
  const { page, tap, requests, save } = await mobile()
  await page.route(
    '**/sound/petals.mp3',
    (route) => route.fulfill({ contentType: 'audio/mpeg', body: 'incomplete' }),
    { times: 1 },
  )
  await tap('plot:0', 'deliver', 'plot:1', 'plot:2', 'deliver')
  await page.waitForFunction(() => qa.loops.length === 1 && qa.level() > 0.001)
  assert.equal((await save()).game.orders, 2)
  assert.equal(requests.length, 2)
  // Retry only the bad file on the next gesture after the backoff.
  await page.waitForTimeout(3100)
  await tap('open:grow')
  await page.waitForFunction(() => qa.decodes === 2)
  assert.equal(requests.length, 3)
  assert.equal(requests.at(-1), url + 'sound/petals.mp3')
  await tap('shop', 'close', 'open:orders', 'plan', 'open:batch', 'many:1')
  assert.deepEqual(await page.evaluate(() => qa.starts), [[...cuts.plant, 1], [...cuts.water, 1]])
  assert.equal((await save()).game.plots.filter((p) => p?.ready).length, 3)
  await page.addInitScript(() => {
    window.AudioContext = undefined
  })
  await page.reload()
  await page.locator('#bed0 .ripe').waitFor()
  await tap('open:batch', 'many:0', 'close', 'deliver')
  assert.equal((await save()).game.orders, 3)
  assert.equal(requests.length, 3)
  await page.close()
  console.log('decode retry, one cue per batch, silent fallback ok')
}

try {
  await garden()
  await slowDecode()
  await recoverDecode()
  assert.deepEqual(errors, [])
  console.log('audio passed', { chromium: browser.version(), taps })
} finally {
  await browser.close()
}

// Run after npm run build with port 5212 free. No routes, SW mocks or save injection.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, mkdtempDisposable, readdir, readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { build } from 'vite'
import { chromium } from 'playwright'
import { postgame } from './letters.mjs'

const origin = 'http://127.0.0.1:5212'
const base = '/bloom-haven/'
const url = origin + base
const output = 'test-results/pwa'
await mkdir(output, { recursive: true })
await using profile = await mkdtempDisposable(output + '/chromium-')
const previous = output + '/previous'
await build({
  logLevel: 'error',
  build: { outDir: previous },
  plugins: [
    {
      name: 'previous-release',
      transform(code, id) {
        if (id.endsWith('/src/main.ts')) return code + '\ndocument.title += " · Previous"'
      },
    },
  ],
})
async function release(dir) {
  const files = new Map()
  for (const name of await readdir(dir, { recursive: true })) {
    if (extname(name)) files.set(base + name, await readFile(join(dir, name)))
  }
  return files
}
const a = await release(previous),
  b = await release('dist')
assert.notDeepEqual(a.get(base + 'sw.js'), b.get(base + 'sw.js'))
assert.notDeepEqual(a.get(base + 'index.html'), b.get(base + 'index.html'))
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
}
let current = a,
  mixed = false
const server = createServer((req, res) => {
  const path = req.url === base ? base + 'index.html' : req.url
  if (['/neighbor/', base + 'api', base + 'bloom.svg?dynamic'].includes(path)) return res.end('network')
  const body = (mixed && path.endsWith('/index.html') ? a : current).get(path)
  res.writeHead(body ? 200 : 404, {
    'Content-Type': types[extname(path)] || 'text/plain',
    'Cache-Control': 'no-store',
  })
  res.end(body)
})
// Browser-level checks for sw.js can bypass DevTools network emulation.
// Stop the origin too, including for the cold start in a second browser process.
async function connect(online) {
  if (online) {
    await new Promise((resolve, reject) => {
      server.once('error', reject).listen(5212, '127.0.0.1', () => {
        server.off('error', reject)
        resolve()
      })
    })
  } else {
    await new Promise((resolve) => {
      server.close(resolve)
      server.closeAllConnections()
    })
  }
  await ctx?.setOffline(!online)
}
const errors = []
let ctx
async function launch(offline) {
  ctx = await chromium.launchPersistentContext(profile.path, {
    viewport: offline ? { width: 390, height: 844 } : { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    offline,
    reducedMotion: 'reduce',
    deviceScaleFactor: 2,
  })
  ctx.setDefaultTimeout(8000)
  ctx.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  ctx.on('weberror', (event) => errors.push(event.error().message))
  await ctx.addInitScript(() => {
    window.starts = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      window.starts.push([this.loop, this.buffer.duration, this.buffer.numberOfChannels])
    }
  })
  const page = ctx.pages()[0]
  const audio = []
  page.on('response', (response) => {
    if (response.url().endsWith('.mp3') && response.fromServiceWorker()) audio.push(response.url())
  })
  const response = await page.goto(url)
  assert.equal(response.fromServiceWorker(), offline)
  await page.locator('#bed0').waitFor()
  return { page, audio, ...postgame(page, 'pwa') }
}

const panel = ['open:settings', 'open:offline']
const check = (p, text) => p.locator('#network').filter({ hasText: text }).waitFor()
const note = (p, text) => p.locator('#download-note').filter({ hasText: text }).waitFor()
const keys = (p) => p.evaluate(() => caches.keys())
const bundle = (p) => p.locator('script').first().getAttribute('src')
const sound = async ({ page, audio }) => {
  await page.waitForFunction(() => starts.some(([loop]) => !loop) && starts.some(([loop]) => loop))
  const loop = await page.evaluate(() => starts.find(([loop]) => loop))
  assert.ok(Math.abs(loop[1] - 40) < 0.001 && loop[2] === 2)
  assert.deepEqual(
    audio.sort(),
    ['gardenloop', 'petals'].map((s) => url + 'sound/' + s + '.mp3'),
  )
}
try {
  await connect(true)
  const first = await launch(false)
  const { page, state, tap, shot } = first
  console.log('Chromium', ctx.browser().version(), 'A', await bundle(page))
  assert.deepEqual(await keys(page), [])
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0)
  assert.equal((await state()).motion, false)
  const cdp = await ctx.newCDPSession(page)
  const manifest = await cdp.send('Page.getAppManifest')
  assert.deepEqual(manifest.errors, [])
  assert.equal(manifest.url, url + 'manifest.webmanifest')
  const meta = JSON.parse(manifest.data)
  for (const key of ['start_url', 'id', 'scope']) assert.equal(new URL(meta[key], manifest.url).href, url)
  assert.equal(meta.id, base)
  assert.equal(meta.display, 'standalone')
  assert.deepEqual(
    await page.evaluate(
      async (icons) =>
        Promise.all(
          icons.map(async ({ src }) => {
            const image = new Image()
            image.src = src
            await image.decode()
            return [image.width, image.height]
          }),
        ),
      meta.icons,
    ),
    [
      [192, 192],
      [512, 512],
    ],
  )
  await tap('plot:0', 'deliver')
  await page.locator('.gearBtn').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await check(page, '파일 받기 전')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('.gearBtn:focus').count())
  await tap(...panel)
  await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: 100000 })
  await tap('offline:download')
  await note(page, '저장 공간')
  await shot('quota')
  assert.deepEqual(await keys(page), [])
  await cdp.send('Storage.overrideQuotaForOrigin', { origin })
  await tap('close', 'plot:1', 'plot:2', 'deliver', ...panel)
  assert.equal((await state()).game.orders, 2)
  await page.evaluate(() => {
    window.progress = []
    navigator.serviceWorker.addEventListener('message', ({ data }) => {
      if (data.type === 'bloom-progress') window.progress.push(data.done)
    })
  })
  await tap('offline:download')
  await check(page, '오프라인 준비 완료')
  assert.deepEqual(
    await page.evaluate(() => progress),
    [...a.keys()].slice(1).map((_, i) => i + 1),
  )
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope), url)
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, [])
  // A second attached CDP session can override the offline setting on navigation.
  await cdp.detach()
  const [old] = await keys(page)
  const paths = await page.evaluate(
    async (name) => (await (await caches.open(name)).keys()).map((r) => new URL(r.url).pathname),
    old,
  )
  assert.deepEqual(paths.sort(), [...a.keys()].filter((key) => !key.endsWith('/sw.js')).sort())
  await page.evaluate(() =>
    caches.open('neighbor-app').then((c) => c.put('/neighbor/', new Response('other'))),
  )
  for (const path of ['/neighbor/', base + 'api', base + 'bloom.svg?dynamic']) {
    const result = page.waitForResponse(origin + path)
    assert.equal(await page.evaluate(async (path) => (await fetch(path)).text(), path), 'network')
    assert.equal((await result).fromServiceWorker(), false)
  }
  await shot('ready')
  await tap('close', 'plot:3', 'plot:3')
  const planted = await state()
  await connect(false)
  await first.reload()
  assert.deepEqual(await state(), planted)
  await page.locator('#bed3 .ripe').waitFor()
  await tap('plot:3')
  await sound(first)
  assert.equal((await state()).game.stock[0], 1)
  console.log(
    'Opt-in, manifest, keyboard, quota retry, scoped cache, offline harvest and original audio OK',
    old,
  )

  current = b
  mixed = true
  await tap(...panel)
  assert.equal(await page.evaluate(() => navigator.onLine), false)
  await check(page, '오프라인 · 플레이 가능')
  await connect(true)
  await check(page, '온라인 ·')
  await note(page, '지금 버전')
  assert.deepEqual(await keys(page), [old, 'neighbor-app'])
  assert.match(await page.title(), /Previous/)
  await connect(false)
  await first.reload()
  assert.match(await page.title(), /Previous/)
  await tap('open:event', 'start', 'open:batch', 'many:2', 'many:1', 'close')
  const challenge = await state()
  mixed = false
  await connect(true)
  await page.locator('body.update').waitFor()
  assert.match(await page.title(), /Previous/)
  assert.deepEqual(await state(), challenge)
  await first.layout()
  await connect(false)
  await tap(...panel)
  await check(page, '새 버전 준비 완료')
  assert.ok(await page.locator('[data-cmd="offline:apply"]').isDisabled())
  await tap('close')
  await page.locator('.growing').first().waitFor({ state: 'hidden' })
  await tap('open:batch', 'many:0', 'finish', 'close', 'plot:3', 'plot:3')
  const before = await state()
  assert.equal(before.game.wins, 1)
  const other = await ctx.newPage()
  assert.ok((await other.goto(url + 'index.html')).fromServiceWorker())
  await other.locator('[data-cmd=retry]').waitFor()
  await tap(...panel)
  await check(page, '새 버전 준비 완료')
  await tap('offline:apply')
  await note(page, '다른 꽃집 탭')
  await other.close()
  await page.setViewportSize({ width: 568, height: 320 })
  await shot('waiting')
  await Promise.all([page.waitForEvent('load'), tap('offline:apply')])
  await page.locator('#bed0').waitFor()
  assert.doesNotMatch(await page.title(), /Previous/)
  assert.deepEqual(await state(), before)
  const cacheNames = await keys(page)
  assert.ok(cacheNames.includes('neighbor-app'))
  const next = cacheNames.find((name) => name !== 'neighbor-app')
  assert.notEqual(old, next)
  assert.ok(next.startsWith('bloom-haven:offline:'))
  assert.equal(cacheNames.length, 2)
  console.log(
    'Rejected mixed release, retained offline A, blocked apply during challenge and with two tabs, confirmed B offline',
    await bundle(page),
    next,
  )
  await page.locator('#bed3 .ripe').waitFor()
  await tap('plot:3', 'plot:0', 'plot:0')
  const after = await state()
  assert.equal(after.game.stock[0], before.game.stock[0] + 1)
  await ctx.close()

  const restarted = await launch(true)
  const p = restarted.page
  assert.deepEqual(await restarted.state(), after)
  await p.locator('#bed0 .ripe').waitFor()
  await restarted.tap('plot:0', ...panel)
  await check(p, '오프라인 · 플레이 가능')
  await sound(restarted)
  await restarted.shot('restarted')
  await connect(true)
  await check(p, '온라인')
  await p.evaluate(async (name) => (await caches.open(name)).delete('sound/petals.mp3'), next)
  await restarted.reload()
  await restarted.tap(...panel)
  await check(p, '파일 확인 필요')
  await restarted.tap('offline:download')
  await check(p, '오프라인 준비 완료')
  const end = await restarted.state()
  p.once('dialog', (dialog) => dialog.accept())
  await restarted.tap('offline:clear')
  await note(p, '지웠어요')
  assert.deepEqual(await keys(p), ['neighbor-app'])
  assert.equal(await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0)
  assert.equal((await p.reload()).fromServiceWorker(), false)
  await p.locator('#bed0').waitFor()
  assert.deepEqual(await restarted.state(), end)
  assert.equal(end.game.stock[0], after.game.stock[0] + 1)
  assert.deepEqual(errors, [])
  console.log(
    'Offline Chromium restart, stereo music and effects, reconnect, repair and clear with mirrors intact. No console/page errors.',
  )
} finally {
  await ctx?.close()
  server.close()
}

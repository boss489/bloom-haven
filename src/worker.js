// VERSION, base and entries are embedded by the production build.
const prefix = 'bloom-haven:offline:'
const name = prefix + VERSION
const paths = new Set(entries.map(([path]) => path))
const index = base + 'index.html'
const inScope = (client) => client.url.startsWith(self.registration.scope)

async function prepare() {
  if (self.registration.scope !== new URL(base, self.location).href) throw Error('Unexpected scope')
  const cache = await caches.open(name)
  const tabs = (await self.clients.matchAll({ includeUncontrolled: true })).filter(inScope)
  let done = 0
  for (const [path, hash] of entries) {
    if (!(await cache.match(path))) {
      const response = await fetch(path, {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout?.(30000),
      })
      if (response.status !== 200) throw Error('Incomplete download')
      const bytes = await response.clone().arrayBuffer()
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
      const actual = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
      if (actual !== hash) throw Error('Mixed release')
      await cache.put(path, response)
    }
    done++
    for (const tab of tabs) tab.postMessage({ type: 'bloom-progress', done, total: entries.length })
  }
}

self.addEventListener('install', (event) => {
  // Until every file passes verification the previous worker keeps serving its own copy.
  event.waitUntil(
    prepare().catch(async (error) => {
      await caches.delete(name)
      throw error
    }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      try {
        for (const key of await caches.keys()) {
          if (key.startsWith(prefix) && key !== name) await caches.delete(key)
        }
      } catch {
        // Failure to reclaim space must not block an already installed release.
      }
    })(),
  )
})

async function complete(shellOnly = false) {
  const stored = await caches.open(name)
  const keys = new Set((await stored.keys()).map((request) => request.url))
  return entries.every(
    ([path]) =>
      (shellOnly && !path.endsWith('.js') && !path.endsWith('.css')) ||
      keys.has(new URL(path, self.location).href),
  )
}

self.addEventListener('message', (event) => {
  const port = event.ports[0]
  if (!port || !event.source || !inScope(event.source)) return
  event.waitUntil(
    (async () => {
      try {
        if (event.data === 'repair') await prepare()
        if (!(await complete())) return port.postMessage('missing')
        if (event.data === 'apply') {
          const tabs = await self.clients.matchAll({ includeUncontrolled: true })
          if (tabs.some((tab) => inScope(tab) && tab.id !== event.source.id)) return port.postMessage('tabs')
          await self.skipWaiting()
        }
        port.postMessage('ready')
      } catch {
        port.postMessage('failed')
      }
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const entry = request.mode === 'navigate' && (url.pathname === base || url.pathname === index)
  if (!entry && (url.search || !paths.has(url.pathname))) return
  event.respondWith(
    (async () => {
      try {
        const hit = await caches.match(entry ? index : url.pathname, { cacheName: name })
        // Don't boot stale HTML if a bundle was evicted and its URL is no longer deployed.
        if (hit && (!entry || (await complete(true)))) return hit
      } catch {
        // Storage may have been revoked after activation.
      }
      return fetch(request)
    })(),
  )
})

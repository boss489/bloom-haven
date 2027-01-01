// Registration is opt-in. A shared Pages origin can also have other apps and a root worker.
const scope = new URL('/bloom-haven/', location.href).href
const script = scope + 'sw.js'
function supportedWorkers() {
  // Privacy settings can make these getters throw even when the properties exist.
  try {
    if (document.querySelector('link[rel=manifest]') && window.caches) return navigator.serviceWorker
  } catch {}
}
const workers = supportedWorkers()
let registration: ServiceWorkerRegistration | undefined
let promptEvent: (Event & { prompt(): Promise<void> }) | undefined
let ready = false
let busy = false
let notice = ''
let progress = ''
let canRestart = false
const failure = '파일을 받지 못했어요. 연결과 저장 공간을 확인한 뒤 다시 시도해 주세요.'

function render() {
  const online = navigator.onLine
  const waiting = registration?.active && registration.waiting
  const downloading = !!registration?.installing || registration?.active?.state === 'activating' || busy
  let state = '파일 받기 전'
  if (!workers) state = '오프라인 기능 미지원'
  else if (waiting) state = '새 버전 준비 완료'
  else if (downloading) state = progress || '파일 확인 중…'
  else if (ready) state = online ? '오프라인 준비 완료' : '플레이 가능'
  else if (registration?.active) state = '파일 확인 필요'
  document.body.classList.toggle('update', !!waiting)
  document
    .querySelector('.gearBtn')
    ?.setAttribute('aria-label', waiting ? '설정 · 새 버전 준비 완료' : '설정')
  const status = document.getElementById('network')
  if (!status) return
  status.textContent = (online ? '온라인' : '오프라인') + ' · ' + state
  const box = document.getElementById('offline')
  if (!box) return
  const message = document.getElementById('download-note')!
  message.textContent =
    notice ||
    (waiting && !canRestart
      ? '임시 플레이 중이거나 수확 도전이 끝나지 않으면 바로 적용할 수 없어요.'
      : waiting
        ? '지금 적용하거나 꽃집 탭을 모두 닫고 다음에 열어도 돼요.'
        : !online && !ready
          ? '연결되면 오프라인 파일을 받아 주세요.'
          : '')
  const button = (op: string) => box.querySelector<HTMLButtonElement>('[data-cmd="offline:' + op + '"]')!
  const download = button('download')
  download.hidden = !workers || !!waiting
  download.disabled = !online || downloading
  download.textContent = ready
    ? '업데이트 확인'
    : registration?.active
      ? '파일 다시 받기'
      : '오프라인 파일 받기'
  button('apply').hidden = !waiting
  button('apply').disabled = downloading || !canRestart
  button('clear').hidden = !registration?.active || downloading
  button('install').hidden = !promptEvent
}

export function showOffline(safe: boolean) {
  canRestart = safe
  render()
  if (document.getElementById('offline')) void discover()
}

function ask(worker: ServiceWorker, action: string) {
  return new Promise<string>((resolve) => {
    const channel = new MessageChannel()
    const finish = (answer: string) => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(answer)
    }
    const timer = window.setTimeout(() => finish('failed'), action === 'repair' ? 60000 : 5000)
    channel.port1.onmessage = (event) => finish(event.data)
    worker.postMessage(action, [channel.port2])
  })
}

async function inspect() {
  const worker = registration?.active
  const answer = worker && (await ask(worker, 'status').catch(() => 'failed'))
  if (worker === registration?.active) ready = answer === 'ready'
  render()
}

const watched = new WeakSet<ServiceWorker>()
function observe(reg: ServiceWorkerRegistration) {
  if (reg.scope !== scope) return
  if (registration !== reg) {
    registration = reg
    reg.onupdatefound = () => {
      progress = notice = ''
      observe(reg)
    }
  }
  const worker = reg.installing || reg.waiting || reg.active
  if (worker && !watched.has(worker)) {
    watched.add(worker)
    let installing = worker.state === 'installing'
    worker.addEventListener('statechange', () => {
      if (registration !== reg) return
      if (worker.state === 'redundant' && installing)
        notice = ready
          ? '새 파일을 받지 못했어요. 지금 버전으로 계속 플레이하고 나중에 다시 시도해 주세요.'
          : failure
      if (worker.state === 'installed') {
        installing = false
        notice = ''
      }
      if (worker.state === 'activated' || worker.state === 'redundant') void inspect()
      render()
    })
  }
  render()
}

async function discover() {
  if (!workers) return
  try {
    const reg = await workers.getRegistration(scope)
    const worker = reg?.installing || reg?.waiting || reg?.active
    if (reg?.scope === scope && worker?.scriptURL === script) observe(reg)
    else registration = undefined
    await inspect()
  } catch {
    notice = failure
    render()
  }
}

export async function offlineAction(action: string, saveForRestart: () => boolean) {
  if (!workers || busy) return
  busy = true
  notice = progress = ''
  try {
    if (action === 'install') {
      await promptEvent?.prompt()
      promptEvent = undefined
    } else if (action === 'clear') {
      if (!confirm('오프라인 파일만 지울까요? 진행 기록은 남아요. 다음에 열 때는 인터넷에 연결해 주세요.'))
        return
      await registration?.unregister()
      registration = undefined
      ready = false
      for (const key of await caches.keys()) {
        if (key.startsWith('bloom-haven:offline:')) await caches.delete(key)
      }
      notice = '오프라인 파일을 지웠어요. 진행 기록은 그대로예요.'
    } else if (action === 'apply') {
      const next = registration?.waiting
      if (!next || !saveForRestart()) return
      let answer = await ask(next, 'apply')
      if (
        answer === 'missing' &&
        navigator.onLine &&
        (await ask(next, 'repair')) === 'ready' &&
        saveForRestart()
      )
        answer = await ask(next, 'apply')
      if (answer === 'tabs') notice = '다른 꽃집 탭을 닫고 다시 눌러 주세요.'
      else if (answer !== 'ready') notice = failure
      else {
        const restart = () => {
          if (next.state !== 'activated') return
          next.removeEventListener('statechange', restart)
          if (saveForRestart()) location.reload()
        }
        next.addEventListener('statechange', restart)
        restart()
      }
    } else if (action === 'download' && navigator.onLine) {
      render()
      if (!registration?.active) {
        observe(await workers.register(script, { scope, updateViaCache: 'none' }))
      } else {
        await registration.update()
        if (!registration.installing && !registration.waiting) {
          if ((await ask(registration.active, 'repair')) !== 'ready') throw Error()
          ready = true
          notice = '최신 파일을 모두 받았어요.'
        }
      }
    }
  } catch {
    notice = action === 'clear' ? '파일을 지우지 못했어요. 브라우저의 저장 설정을 확인해 주세요.' : failure
    await inspect()
  } finally {
    busy = false
    render()
  }
}

if (workers) {
  workers.addEventListener('message', ({ source, data }) => {
    if (!(source instanceof ServiceWorker) || source.scriptURL !== script || data?.type !== 'bloom-progress')
      return
    progress = '파일 받는 중 ' + data.done + '/' + data.total
    render()
  })
  workers.addEventListener('controllerchange', () => void discover())
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    promptEvent = event as typeof promptEvent
    render()
  })
  window.addEventListener('appinstalled', () => {
    promptEvent = undefined
    render()
  })
  window.addEventListener('online', () => {
    notice = ''
    render()
    if (registration?.active && !registration.waiting && !registration.installing && !busy)
      void registration.update().catch(() => {})
  })
  window.addEventListener('offline', () => {
    notice = ''
    render()
  })
  window.addEventListener('pageshow', () => void discover())
}

import { maxWaitMs, pendingCue, voiceFor, type Cue, type Pending } from './samples.ts'

const musicLevel = 0.17
const preferences = { enabled: 'bloom-haven.audio', music: 'bloom-haven.music' }
function readSetting(key: string) {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

type Asset = 'petals' | 'gardenloop'

class Sound {
  enabled = readSetting(preferences.enabled)
  music = readSetting(preferences.music)
  private active = false
  private context?: AudioContext
  private output?: GainNode
  private loop?: GainNode
  private buffers: Partial<Record<Asset, AudioBuffer>> = {}
  private retryAt: Partial<Record<Asset, number>> = {}
  private first?: Pending
  private playing = new Set<AudioBufferSourceNode>()
  private last = new Map<Cue, number>()
  private suspendTimer = 0

  private get audible() {
    return this.active && this.enabled && !document.hidden
  }

  // Never create a context on load, in the locked tab or on visibility changes.
  unlock() {
    if (!this.audible || !window.AudioContext) return
    try {
      if (!this.context || this.context.state === 'closed') {
        const c = new AudioContext({ latencyHint: 'interactive' })
        const master = c.createGain()
        const limit = c.createDynamicsCompressor()
        limit.threshold.value = -10
        limit.ratio.value = 6
        limit.attack.value = 0.003
        master.connect(limit).connect(c.destination)
        this.context = c
        this.output = master
        this.loop = undefined
        this.retryAt = {}
        this.clearVoices()
        c.onstatechange = () => {
          if (this.context !== c) return
          if (c.state === 'running') this.flush()
          else this.clearVoices()
        }
      }
      const c = this.context
      if (c.state !== 'running') void c.resume().catch(() => {})
      if (!this.buffers.petals) void this.load(c, 'petals')
      if (this.music && !this.buffers.gardenloop) void this.load(c, 'gardenloop')
    } catch {
      // Gameplay remains usable on devices without working Web Audio.
    }
  }

  private async load(c: AudioContext, name: Asset) {
    if (performance.now() < (this.retryAt[name] ?? 0)) return
    this.retryAt[name] = Infinity
    try {
      const response = await fetch('sound/' + name + '.mp3')
      if (!response.ok) throw Error('Audio unavailable')
      const buffer = await c.decodeAudioData(await response.arrayBuffer())
      if (c !== this.context || c.state === 'closed') return
      this.buffers[name] = buffer
      this.flush()
    } catch {
      // Retry only the failed file, on a later gesture.
      if (c === this.context) this.retryAt[name] = performance.now() + 3000
    }
  }

  private flush() {
    const c = this.context
    if (!this.audible || !c || c.state !== 'running' || !this.output) return
    if (this.buffers.petals && this.first) {
      const cue = this.first
      this.first = undefined
      if (performance.now() - cue.at < maxWaitMs) this.play(cue.key)
    }
    if (this.music && this.buffers.gardenloop && !this.loop) {
      const source = c.createBufferSource()
      const gain = c.createGain()
      source.loop = true
      source.buffer = this.buffers.gardenloop
      gain.gain.value = 0
      gain.gain.setTargetAtTime(musicLevel, c.currentTime, 0.18)
      source.connect(gain).connect(this.output)
      source.start()
      this.loop = gain
    }
  }

  play(key: Cue) {
    const c = this.context
    if (!this.audible || !c || !this.output || c.state === 'closed') return
    if (!this.buffers.petals || c.state !== 'running') {
      this.first = pendingCue(this.first, key, performance.now())
      return
    }
    const now = c.currentTime
    const cue = voiceFor(key, this.playing.size, now - (this.last.get(key) ?? -1))
    if (!cue) return
    const { start, duration, level, rate } = cue
    const end = now + duration / rate
    const voice = c.createBufferSource()
    const gain = c.createGain()
    voice.buffer = this.buffers.petals
    voice.playbackRate.value = rate
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(level, now + 0.001)
    gain.gain.setValueAtTime(level, end - 0.006)
    gain.gain.linearRampToValueAtTime(0, end)
    voice.connect(gain).connect(this.output)
    voice.onended = () => {
      this.playing.delete(voice)
      voice.disconnect()
      gain.disconnect()
    }
    voice.start(now, start, duration)
    this.playing.add(voice)
    this.last.set(key, now)
  }

  private clearVoices(when = 0) {
    this.first = undefined
    this.last.clear()
    for (const voice of this.playing) voice.stop(when)
    this.playing.clear()
  }

  onStorage(key: string | null) {
    if (key !== null && key !== preferences.enabled && key !== preferences.music) return false
    this.enabled = readSetting(preferences.enabled)
    this.music = readSetting(preferences.music)
    this.sync(this.active)
    return true
  }

  toggle(key: keyof typeof preferences) {
    this[key] = !this[key]
    try {
      localStorage.setItem(preferences[key], this[key] ? 'on' : 'off')
    } catch {
      // The setting still works for this session.
    }
    this.sync(this.active)
    if (this.audible) this.unlock()
  }

  // Follow the game's save lock as well as page visibility.
  sync(active: boolean) {
    this.active = active
    clearTimeout(this.suspendTimer)
    const c = this.context
    if (!c || !this.output || c.state === 'closed') return
    const gain = this.output.gain
    const now = c.currentTime
    gain.cancelScheduledValues(now)
    if (!this.audible) {
      // Fade an explicit mute. A page being frozen cannot rely on timers.
      const fade = active && !document.hidden && c.state === 'running'
      if (fade) gain.setTargetAtTime(0, now, 0.003)
      else gain.setValueAtTime(0, now)
      this.clearVoices(fade ? now + 0.02 : 0)
      const suspend = () => {
        if (!this.audible && c.state !== 'closed') void c.suspend().catch(() => {})
      }
      if (fade) this.suspendTimer = window.setTimeout(suspend, 32)
      else suspend()
    } else {
      gain.setTargetAtTime(1, now, 0.005)
      this.loop?.gain.setTargetAtTime(this.music ? musicLevel : 0, now, 0.02)
      if (c.state !== 'running') void c.resume().catch(() => {})
      this.flush()
    }
  }
}

export const sound = new Sound()

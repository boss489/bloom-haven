// Start and duration in seconds in sound/petals.mp3 (gapless decode).
export const cuts = {
  plant: [0.05, 0.259354],
  pluck: [0.359354, 0.226104],
  water: [0.635458, 0.402687],
  order: [1.088146, 1.358958],
} as const

export type Cue = keyof typeof cuts | 'care'

// Leave room for a harvest during quick tending and a delivery after that.
const mix = {
  plant: { level: 0.22, limit: 4 },
  water: { level: 0.39, limit: 4 },
  care: { level: 0.14, limit: 3 },
  pluck: { level: 0.38, limit: 5 },
  order: { level: 0.3, limit: 6 },
}

export function voiceFor(key: Cue, playing: number, secondsSinceLast: number) {
  const { level, limit } = mix[key]
  if (playing >= limit || secondsSinceLast < 0.04) return
  // A growing flower gets a softer, higher droplet. Only a real harvest gets a pluck.
  const [start, duration] = cuts[key === 'care' ? 'water' : key]
  return { start, duration, level, rate: key === 'care' ? 1.22 : 1 }
}

export const maxWaitMs = 80
export type Pending = { key: Cue; at: number }
export function pendingCue(previous: Pending | undefined, key: Cue, at: number): Pending {
  if (key !== 'order' && previous?.key === 'order' && at - previous.at < maxWaitMs) return previous
  return { key, at }
}

let context: AudioContext | null = null
let audioDisabled = false

function ensureContext(): AudioContext | null {
  if (audioDisabled) return null
  try {
    if (context === null) {
      const Ctor = window.AudioContext
      if (Ctor === undefined) return null
      context = new Ctor()
    }
    if (context.state === 'suspended') {
      // best-effort: a rejected resume just leaves the next blip silent
      context.resume().catch((error: unknown) => console.error('audio resume failed', error))
    }
    return context
  } catch (error) {
    // Missing or blocked audio output must never throw into game or UI handlers
    audioDisabled = true
    console.error('audio init failed', error)
    return null
  }
}

function blip(
  frequencyStart: number,
  frequencyEnd: number,
  durationMs: number,
  volume: number,
  type: OscillatorType,
): void {
  const ctx = ensureContext()
  if (ctx === null) return
  try {
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    const now = ctx.currentTime
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequencyStart, now)
    oscillator.frequency.exponentialRampToValueAtTime(frequencyEnd, now + durationMs / 1000)
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start(now)
    oscillator.stop(now + durationMs / 1000)
  } catch (error) {
    audioDisabled = true
    console.error('audio playback failed', error)
  }
}

export function playClear(count: number): void {
  blip(520 + Math.min(count, 8) * 40, 180, 90, 0.12, 'sine')
}

export function playInvalid(): void {
  blip(160, 110, 70, 0.06, 'triangle')
}

export function playClick(): void {
  blip(320, 260, 40, 0.05, 'sine')
}

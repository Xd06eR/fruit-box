import { getSettings } from './settings'

export type ButtonFamily =
  | 'primaryWood'
  | 'paperBtn'
  | 'heroDisc'
  | 'woodPill'
  | 'iconBtn'
  | 'ghostPill'
  | 'cardTarget'
  | 'selectRow'

export type EndingKind = 'perfect' | 'over' | 'stuck'

interface VoiceTune {
  pitch: number
  dur: number
  vol: number
  snap: number
}

interface ClickSpec {
  bodyF: number
  bodyTo: number
  snapF: number
  snapTo: number
  dur: number
  bodyVol: number
  snapVol: number
  type?: OscillatorType
  subF?: number
  subTo?: number
}

interface ToneSpec {
  f: number
  to?: number
  type?: OscillatorType
  dur: number
  vol: number
  at?: number
  attack?: number
}

interface NoiseSpec {
  dur: number
  vol: number
  type?: BiquadFilterType
  f: number
  to?: number
  q?: number
  at?: number
}

// Tactile voice tuning (pitch / duration / volume / click-snap multipliers per family)
const TUNE: Record<ButtonFamily | 'invalid', VoiceTune> = {
  primaryWood: { pitch: 0.95, dur: 1.1, vol: 1.1, snap: 1.05 },
  paperBtn: { pitch: 0.95, dur: 0.9, vol: 0.95, snap: 0.85 },
  heroDisc: { pitch: 1.0, dur: 0.95, vol: 1.05, snap: 0.9 },
  woodPill: { pitch: 1.0, dur: 0.85, vol: 1.0, snap: 1.1 },
  iconBtn: { pitch: 0.95, dur: 0.85, vol: 0.9, snap: 0.65 },
  ghostPill: { pitch: 1.0, dur: 0.9, vol: 1.05, snap: 0.85 },
  cardTarget: { pitch: 1.0, dur: 0.9, vol: 1.05, snap: 0.75 },
  selectRow: { pitch: 0.95, dur: 0.8, vol: 0.85, snap: 0.75 },
  invalid: { pitch: 1.1, dur: 1.0, vol: 1.0, snap: 1.0 },
}

let context: AudioContext | null = null
let masterGain: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let audioDisabled = false

function audibleGain(): number {
  const { sfxMuted, sfxVolume } = getSettings()
  return sfxMuted ? 0 : (sfxVolume / 100) * 0.5
}

function ensureContext(): AudioContext | null {
  if (audioDisabled) return null
  try {
    if (context === null) {
      const Ctor = window.AudioContext
      if (Ctor === undefined) return null
      context = new Ctor()
      const comp = context.createDynamicsCompressor()
      comp.threshold.value = -14
      comp.knee.value = 18
      comp.ratio.value = 5
      comp.attack.value = 0.003
      comp.release.value = 0.18
      masterGain = context.createGain()
      // set the initial gain directly so the first transient never ramps down from WebAudio's 1.0 default
      masterGain.gain.setValueAtTime(audibleGain(), context.currentTime)
      masterGain.connect(comp).connect(context.destination)
      const length = Math.floor(context.sampleRate * 0.5)
      noiseBuffer = context.createBuffer(1, length, context.sampleRate)
      const data = noiseBuffer.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    }
    masterGain?.gain.setTargetAtTime(audibleGain(), context.currentTime, 0.01)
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

function tone(ctx: AudioContext, spec: ToneSpec): void {
  if (masterGain === null) return
  const t0 = ctx.currentTime + (spec.at ?? 0)
  const dur = spec.dur
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = spec.type ?? 'sine'
  osc.frequency.setValueAtTime(Math.max(20, spec.f), t0)
  if (spec.to !== undefined && spec.to !== spec.f) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.to), t0 + dur)
  }
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, spec.vol), t0 + (spec.attack ?? 0.003))
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(masterGain)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
}

function noise(ctx: AudioContext, spec: NoiseSpec): void {
  if (masterGain === null || noiseBuffer === null) return
  const t0 = ctx.currentTime + (spec.at ?? 0)
  const dur = spec.dur
  const to = spec.to ?? spec.f
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = spec.type ?? 'bandpass'
  filter.Q.value = spec.q ?? 1
  filter.frequency.setValueAtTime(spec.f, t0)
  if (to !== spec.f) filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, spec.vol), t0 + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(filter).connect(gain).connect(masterGain)
  src.start(t0)
  src.stop(t0 + dur + 0.02)
  src.onended = () => {
    src.disconnect()
    filter.disconnect()
    gain.disconnect()
  }
}

function clickSynth(ctx: AudioContext, t: VoiceTune, spec: ClickSpec): void {
  const d = spec.dur * t.dur
  const p = t.pitch
  noise(ctx, {
    dur: 0.014 * t.dur,
    vol: spec.snapVol * t.snap * t.vol,
    f: spec.snapF * p,
    to: spec.snapTo * p,
    q: 0.9,
  })
  tone(ctx, { f: spec.bodyF * p, to: spec.bodyTo * p, type: spec.type ?? 'triangle', dur: d, vol: spec.bodyVol * t.vol })
  tone(ctx, {
    f: (spec.subF ?? spec.bodyTo * 0.55) * p,
    to: (spec.subTo ?? spec.bodyTo * 0.45) * p,
    dur: d * 0.7,
    vol: spec.bodyVol * 0.35 * t.vol,
  })
}

function safePlay(play: (ctx: AudioContext) => void): void {
  const ctx = ensureContext()
  if (ctx === null || audibleGain() === 0) return
  try {
    play(ctx)
  } catch (error) {
    audioDisabled = true
    console.error('audio playback failed', error)
  }
}

const BUTTON_CLICKS: Record<ButtonFamily, ClickSpec> = {
  primaryWood: { bodyF: 300, bodyTo: 170, snapF: 1900, snapTo: 1100, dur: 0.07, bodyVol: 0.11, snapVol: 0.06 },
  paperBtn: { bodyF: 520, bodyTo: 320, snapF: 2400, snapTo: 1300, dur: 0.045, bodyVol: 0.085, snapVol: 0.045 },
  heroDisc: { bodyF: 460, bodyTo: 680, snapF: 2400, snapTo: 1400, dur: 0.07, bodyVol: 0.1, snapVol: 0.05, type: 'sine', subF: 230, subTo: 340 },
  woodPill: { bodyF: 390, bodyTo: 220, snapF: 2100, snapTo: 1200, dur: 0.06, bodyVol: 0.1, snapVol: 0.05 },
  iconBtn: { bodyF: 660, bodyTo: 430, snapF: 2800, snapTo: 1700, dur: 0.032, bodyVol: 0.065, snapVol: 0.04 },
  ghostPill: { bodyF: 440, bodyTo: 290, snapF: 1700, snapTo: 1000, dur: 0.045, bodyVol: 0.06, snapVol: 0.025, type: 'sine' },
  cardTarget: { bodyF: 250, bodyTo: 140, snapF: 1300, snapTo: 700, dur: 0.09, bodyVol: 0.11, snapVol: 0.04, type: 'sine' },
  selectRow: { bodyF: 700, bodyTo: 520, snapF: 2600, snapTo: 1600, dur: 0.03, bodyVol: 0.06, snapVol: 0.03 },
}

export function playButtonVoice(family: ButtonFamily): void {
  safePlay((ctx) => {
    const t = TUNE[family]
    clickSynth(ctx, t, BUTTON_CLICKS[family])
    if (family === 'cardTarget') {
      // E5 is the major third of the C-major palette shared by the clear and end voices
      tone(ctx, { f: 659.25 * t.pitch, dur: 0.18 * t.dur, vol: 0.045 * t.vol, at: 0.03 })
    }
  })
}

export function playToolVoice(tool: 'undo' | 'hint'): void {
  safePlay((ctx) => {
    clickSynth(ctx, TUNE.paperBtn, BUTTON_CLICKS.paperBtn)
    if (tool === 'undo') {
      tone(ctx, { f: 280, to: 560, dur: 0.11, vol: 0.045, at: 0.02 })
      noise(ctx, { dur: 0.11, vol: 0.025, f: 500, to: 1800, q: 2, at: 0.02 })
      return
    }
    tone(ctx, { f: 659.25, dur: 0.13, vol: 0.05, at: 0.03 })
    tone(ctx, { f: 830.61, dur: 0.2, vol: 0.05, at: 0.1 })
  })
}

export function playClear(): void {
  safePlay((ctx) => {
    // two-pip clip resolving G6 -> C7 into the C-major root; a 32ms gap keeps both pips distinct on phone speakers
    noise(ctx, { dur: 0.007, vol: 0.048, f: 3400, to: 2200, q: 0.9 })
    tone(ctx, { f: 1567.98, to: 1460, type: 'triangle', dur: 0.038, vol: 0.105, attack: 0.002 })
    tone(ctx, { f: 1567.98, dur: 0.04, vol: 0.075, attack: 0.002 })
    noise(ctx, { dur: 0.007, vol: 0.048, f: 3800, to: 2500, q: 0.9, at: 0.032 })
    tone(ctx, { f: 2093, to: 1920, type: 'triangle', dur: 0.055, vol: 0.11, at: 0.032, attack: 0.002 })
    tone(ctx, { f: 2093, dur: 0.058, vol: 0.08, at: 0.032, attack: 0.002 })
  })
}

export function playInvalid(): void {
  safePlay((ctx) => {
    const t = TUNE.invalid
    tone(ctx, { f: 210 * t.pitch, to: 130 * t.pitch, dur: 0.09 * t.dur, vol: 0.095 * t.vol })
    noise(ctx, { dur: 0.03 * t.dur, vol: 0.04 * t.vol, type: 'lowpass', f: 460 * t.pitch, to: 220 * t.pitch })
    tone(ctx, { f: 680 * t.pitch, to: 460 * t.pitch, dur: 0.045 * t.dur, vol: 0.032 * t.vol })
  })
}

export function playEndStinger(kind: EndingKind, isNewBest: boolean): void {
  safePlay((ctx) => {
    if (kind === 'perfect') {
      const notes = [523.25, 659.25, 783.99, 1046.5]
      for (const [i, f] of notes.entries()) {
        const at = i * 0.09
        tone(ctx, { f, type: 'triangle', dur: 0.26, vol: 0.095, at })
        tone(ctx, { f: f * 2, dur: 0.18, vol: 0.03, at })
      }
      noise(ctx, { dur: 0.35, vol: 0.025, f: 2000, to: 4800, at: 0.27 })
    } else if (kind === 'over') {
      tone(ctx, { f: 392, type: 'triangle', dur: 0.16, vol: 0.09 })
      tone(ctx, { f: 523.25, type: 'triangle', dur: 0.32, vol: 0.095, at: 0.13 })
      tone(ctx, { f: 1046.5, dur: 0.28, vol: 0.03, at: 0.13 })
    } else {
      tone(ctx, { f: 329.63, dur: 0.15, vol: 0.08 })
      tone(ctx, { f: 261.63, dur: 0.32, vol: 0.085, at: 0.14 })
    }
    if (isNewBest) {
      // let the ending chord land before the record sparkle crowns it
      const sparkleAt = kind === 'perfect' ? 0.42 : 0.18
      const sparkle = [1046.5, 1318.51, 1567.98, 2093]
      for (const [i, f] of sparkle.entries()) {
        tone(ctx, { f, dur: 0.14, vol: 0.045, at: sparkleAt + i * 0.055 })
      }
    }
  })
}

export function playStuckCue(): void {
  safePlay((ctx) => {
    // whole-step D4 -> C4 mallet descent stays distinct from the stuck end stinger's minor third
    tone(ctx, { f: 293.66, type: 'triangle', dur: 0.11, vol: 0.085, attack: 0.008 })
    tone(ctx, { f: 261.63, type: 'triangle', dur: 0.22, vol: 0.09, at: 0.12, attack: 0.008 })
  })
}

import { getSettings, onSettingsChange } from './settings'
import { makeBgmChain, makeRunChain } from './bgm/toolkit'
import type { BgmFusionChain, RunHandle } from './bgm/toolkit'
import { BGM_TRACK_MODULES } from './bgm/tracks'
import { DEFAULT_BGM_TUNE } from './bgm/types'

export type ButtonFamily =
  | 'primaryWood'
  | 'paperBtn'
  | 'heroDisc'
  | 'woodPill'
  | 'iconBtn'
  | 'ghostPill'
  | 'cardTarget'
  | 'selectRow'

type WoodButtonFamily = 'primaryWood' | 'woodPill' | 'cardTarget'
type SingleButtonFamily = Exclude<ButtonFamily, WoodButtonFamily>

export type EndingKind = 'perfect' | 'over' | 'stuck'

interface WoodClackSpec {
  bodyF: number
  snapF: number
  bodyVol: number
  snapVol: number
}

interface MalletSpec {
  f: number
  at: number
  dur: number
  vol: number
  tick: number
  dest?: AudioNode
}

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
  dest?: AudioNode
}

interface NoiseSpec {
  dur: number
  vol: number
  type?: BiquadFilterType
  f: number
  to?: number
  q?: number
  at?: number
  dest?: AudioNode
}

// Tactile voice tuning (pitch / duration / volume / click-snap multipliers per single-click family)
const TUNE: Record<SingleButtonFamily | 'invalid', VoiceTune> = {
  paperBtn: { pitch: 0.95, dur: 0.9, vol: 0.95, snap: 0.85 },
  heroDisc: { pitch: 1.0, dur: 0.95, vol: 1.05, snap: 0.9 },
  iconBtn: { pitch: 0.95, dur: 0.85, vol: 0.9, snap: 0.65 },
  ghostPill: { pitch: 1.0, dur: 0.9, vol: 1.05, snap: 0.85 },
  selectRow: { pitch: 0.95, dur: 0.8, vol: 0.85, snap: 0.75 },
  invalid: { pitch: 1.1, dur: 1.0, vol: 1.0, snap: 1.0 },
}

// Wooden double-clack ("ka-tak"): low-mid body at 0ms plus a lighter high tick at +48ms
const WOOD_CLACKS: Record<WoodButtonFamily, WoodClackSpec> = {
  primaryWood: { bodyF: 155, snapF: 2500, bodyVol: 0.15, snapVol: 0.058 },
  woodPill: { bodyF: 170, snapF: 2500, bodyVol: 0.14, snapVol: 0.052 },
  cardTarget: { bodyF: 130, snapF: 2200, bodyVol: 0.15, snapVol: 0.052 },
}

const SFX_BOOST = {
  clear: 3.2,
  wood: 2.6,
  click: 3.0,
  invalid: 2.4,
  stinger: 1.05,
  tool: 2.2,
  stuck: 1.0,
} as const

const MUSIC_SCALE = 0.34

let context: AudioContext | null = null
let comp: DynamicsCompressorNode | null = null
let masterGain: GainNode | null = null
let previewBus: GainNode | null = null
let musicGain: GainNode | null = null
let bgmChain: BgmFusionChain | null = null
let bgmRun: RunHandle | null = null
let bgmTimer: ReturnType<typeof setInterval> | null = null
let noiseBuffer: AudioBuffer | null = null
let audioDisabled = false

function audibleGain(): number {
  const { sfxMuted, sfxVolume } = getSettings()
  return sfxMuted ? 0 : (sfxVolume / 100) * 0.8
}

function musicAudibleGain(): number {
  const { musicMuted, musicVolume } = getSettings()
  return musicMuted ? 0 : (musicVolume / 100) * MUSIC_SCALE
}

function syncChannelGains(ctx: AudioContext): void {
  const now = ctx.currentTime
  if (masterGain !== null) {
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setTargetAtTime(audibleGain(), now, 0.01)
  }
  if (musicGain !== null) {
    musicGain.gain.cancelScheduledValues(now)
    musicGain.gain.setTargetAtTime(musicAudibleGain(), now, 0.02)
  }
}

function ensureContext(): AudioContext | null {
  if (audioDisabled) return null
  try {
    if (context === null) {
      const Ctor = window.AudioContext
      if (Ctor === undefined) return null
      context = new Ctor()
      onSettingsChange(() => {
        if (context !== null && !audioDisabled) syncChannelGains(context)
      })
      const compNode = context.createDynamicsCompressor()
      comp = compNode
      compNode.threshold.value = -14
      compNode.knee.value = 18
      compNode.ratio.value = 5
      compNode.attack.value = 0.003
      compNode.release.value = 0.18
      masterGain = context.createGain()
      // Direct value assignment before any automation exists: cancelling at the same
      // timestamp in Blink would discard the initial value and start from 1.0.
      masterGain.gain.value = audibleGain()
      masterGain.connect(compNode).connect(context.destination)
      const length = Math.floor(context.sampleRate * 0.5)
      noiseBuffer = context.createBuffer(1, length, context.sampleRate)
      const data = noiseBuffer.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    } else {
      syncChannelGains(context)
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
  osc.connect(gain).connect(spec.dest ?? masterGain)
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
  src.connect(filter).connect(gain).connect(spec.dest ?? masterGain)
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
  const boost = SFX_BOOST.click
  noise(ctx, {
    dur: 0.014 * t.dur,
    vol: spec.snapVol * t.snap * t.vol * boost,
    f: spec.snapF * p,
    to: spec.snapTo * p,
    q: 0.9,
  })
  tone(ctx, { f: spec.bodyF * p, to: spec.bodyTo * p, type: spec.type ?? 'triangle', dur: d, vol: spec.bodyVol * t.vol * boost })
  tone(ctx, {
    f: (spec.subF ?? spec.bodyTo * 0.55) * p,
    to: (spec.subTo ?? spec.bodyTo * 0.45) * p,
    dur: d * 0.7,
    vol: spec.bodyVol * 0.35 * t.vol * boost,
  })
}

function woodClack(ctx: AudioContext, spec: WoodClackSpec): void {
  const bodyF = spec.bodyF
  const snapF = spec.snapF
  const bodyVol = spec.bodyVol * SFX_BOOST.wood
  const snapVol = spec.snapVol * SFX_BOOST.wood
  tone(ctx, { f: bodyF * 1.4, to: bodyF * 0.85, type: 'triangle', dur: 0.042, vol: bodyVol, attack: 0.004 })
  tone(ctx, { f: bodyF * 0.75, dur: 0.05, vol: bodyVol * 0.85, attack: 0.005 })
  noise(ctx, { dur: 0.014, vol: snapVol, f: snapF, to: snapF * 0.6, q: 0.9 })
  noise(ctx, { dur: 0.022, vol: snapVol * 0.85, f: snapF * 1.35, to: snapF * 0.85, q: 0.9, at: 0.048 })
  tone(ctx, { f: bodyF * 1.2, to: bodyF * 0.8, type: 'triangle', dur: 0.028, vol: bodyVol * 0.38, at: 0.048, attack: 0.003 })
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

const BUTTON_CLICKS: Record<SingleButtonFamily, ClickSpec> = {
  paperBtn: { bodyF: 520, bodyTo: 320, snapF: 2400, snapTo: 1300, dur: 0.045, bodyVol: 0.085, snapVol: 0.045 },
  heroDisc: { bodyF: 460, bodyTo: 680, snapF: 2400, snapTo: 1400, dur: 0.07, bodyVol: 0.1, snapVol: 0.05, type: 'sine', subF: 230, subTo: 340 },
  iconBtn: { bodyF: 660, bodyTo: 430, snapF: 2800, snapTo: 1700, dur: 0.032, bodyVol: 0.065, snapVol: 0.04 },
  ghostPill: { bodyF: 440, bodyTo: 290, snapF: 1700, snapTo: 1000, dur: 0.045, bodyVol: 0.06, snapVol: 0.025, type: 'sine' },
  selectRow: { bodyF: 700, bodyTo: 520, snapF: 2600, snapTo: 1600, dur: 0.03, bodyVol: 0.06, snapVol: 0.03 },
}

export function playButtonVoice(family: ButtonFamily): void {
  safePlay((ctx) => {
    if (family === 'primaryWood' || family === 'woodPill' || family === 'cardTarget') {
      woodClack(ctx, WOOD_CLACKS[family])
      if (family === 'cardTarget') {
        // E5 is the major third of the C-major palette shared by the clear and end voices
        tone(ctx, { f: 659.25, dur: 0.162, vol: 0.047, at: 0.04 })
      }
      return
    }
    clickSynth(ctx, TUNE[family], BUTTON_CLICKS[family])
  })
}

export function playToolVoice(tool: 'undo' | 'hint'): void {
  safePlay((ctx) => {
    clickSynth(ctx, TUNE.paperBtn, BUTTON_CLICKS.paperBtn)
    const boost = SFX_BOOST.tool
    if (tool === 'undo') {
      tone(ctx, { f: 280, to: 560, dur: 0.11, vol: 0.045 * boost, at: 0.02 })
      noise(ctx, { dur: 0.11, vol: 0.025 * boost, f: 500, to: 1800, q: 2, at: 0.02 })
      return
    }
    tone(ctx, { f: 659.25, dur: 0.13, vol: 0.05 * boost, at: 0.03 })
    tone(ctx, { f: 830.61, dur: 0.2, vol: 0.05 * boost, at: 0.1 })
  })
}

export function playClear(): void {
  safePlay((ctx) => {
    // two-pip clip resolving G6 -> C7 into the C-major root; a 32ms gap keeps both pips distinct on phone speakers
    const boost = SFX_BOOST.clear
    noise(ctx, { dur: 0.007, vol: 0.048 * boost, f: 3400, to: 2200, q: 0.9 })
    tone(ctx, { f: 1567.98, to: 1460, type: 'triangle', dur: 0.038, vol: 0.105 * boost, attack: 0.002 })
    tone(ctx, { f: 1567.98, dur: 0.04, vol: 0.075 * boost, attack: 0.002 })
    noise(ctx, { dur: 0.007, vol: 0.048 * boost, f: 3800, to: 2500, q: 0.9, at: 0.032 })
    tone(ctx, { f: 2093, to: 1920, type: 'triangle', dur: 0.055, vol: 0.11 * boost, at: 0.032, attack: 0.002 })
    tone(ctx, { f: 2093, dur: 0.058, vol: 0.08 * boost, at: 0.032, attack: 0.002 })
  })
}

export function playInvalid(): void {
  safePlay((ctx) => {
    const t = TUNE.invalid
    const boost = SFX_BOOST.invalid
    tone(ctx, { f: 210 * t.pitch, to: 130 * t.pitch, dur: 0.09 * t.dur, vol: 0.095 * t.vol * boost })
    noise(ctx, { dur: 0.03 * t.dur, vol: 0.04 * t.vol * boost, type: 'lowpass', f: 460 * t.pitch, to: 220 * t.pitch })
    tone(ctx, { f: 680 * t.pitch, to: 460 * t.pitch, dur: 0.045 * t.dur, vol: 0.032 * t.vol * boost })
  })
}

function orchardMallet(ctx: AudioContext, spec: MalletSpec): void {
  const { f, at, dur, vol, tick, dest } = spec
  const boost = SFX_BOOST.stinger
  if (tick > 0) {
    noise(ctx, { dur: 0.006, vol: tick * boost, f: 3200, to: 2200, q: 0.9, at, dest })
  }
  tone(ctx, { f, type: 'triangle', dur, vol: vol * boost, at, attack: 0.006, dest })
  tone(ctx, { f, dur: dur * 1.1, vol: vol * 0.72 * boost, at, attack: 0.008, dest })
  tone(ctx, { f: f * 2, type: 'triangle', dur: dur * 0.45, vol: vol * 0.18 * boost, at, attack: 0.006, dest })
}

// Shared congratulatory G4 -> C5 -> E5 -> G5 rise over C5 + C4 for both Game over and No moves left
const CONGRATULATORY_NOTES: MalletSpec[] = [
  { f: 392, at: 0, dur: 0.16, vol: 0.085, tick: 0.014 * 0.875 },
  { f: 523.25, at: 0.09, dur: 0.16, vol: 0.085, tick: 0.014 * 0.875 },
  { f: 659.25, at: 0.18, dur: 0.16, vol: 0.085, tick: 0.014 * 0.875 },
  { f: 783.99, at: 0.28, dur: 0.28, vol: 0.1, tick: 0.014 * 0.875 },
  { f: 523.25, at: 0.28, dur: 0.26, vol: 0.038, tick: 0.014 * 0.3 },
  { f: 261.63, at: 0.28, dur: 0.28, vol: 0.03, tick: 0 },
]

const PERFECT_ASCENT = [523.25, 698.46, 783.99, 1046.5, 1318.51, 1567.98, 2093]
const PERFECT_ASCENT_AT = [0, 0.1, 0.2, 0.3, 0.42, 0.52, 0.62]
const NEW_BEST_CROWN = [1318.51, 1567.98, 2093, 2637]

function playPerfectFanfare(ctx: AudioContext, dest?: AudioNode): void {
  for (const [i, f] of PERFECT_ASCENT.entries()) {
    const isFinal = i === PERFECT_ASCENT.length - 1
    orchardMallet(ctx, {
      f,
      at: PERFECT_ASCENT_AT[i] ?? 0,
      dur: isFinal ? 0.34 : 0.18,
      vol: isFinal ? 0.11 : 0.09,
      tick: 0.014 * 0.875,
      dest,
    })
  }
  // Tight C-major chord ring leaves clean air before a New best crown
  for (const f of [523.25, 659.25, 783.99]) {
    orchardMallet(ctx, { f, at: 0.62, dur: 0.34, vol: 0.042, tick: 0.014 * 0.3, dest })
  }
  noise(ctx, { dur: 0.28, vol: 0.014 * SFX_BOOST.stinger, f: 2600, to: 5200, q: 0.8, at: 0.62, dest })
}

export function playEndStinger(kind: EndingKind, isNewBest: boolean): void {
  safePlay((ctx) => {
    if (kind === 'perfect') {
      playPerfectFanfare(ctx)
    } else {
      for (const note of CONGRATULATORY_NOTES) orchardMallet(ctx, note)
    }
    if (isNewBest) {
      // E6-G6-C7-E7 crown enters after the base phrase has decayed
      const at0 = kind === 'perfect' ? 0.88 : 0.5
      for (const [i, f] of NEW_BEST_CROWN.entries()) {
        orchardMallet(ctx, { f, at: at0 + i * 0.065, dur: 0.22, vol: 0.058, tick: 0.014 * 0.5 })
      }
    }
  })
}

export function playSfxPreview(): void {
  safePlay((ctx) => {
    if (masterGain === null) return
    stopBgm()
    if (previewBus !== null) {
      // Fade out a previous Settings preview quickly so rapid slider releases never stack fanfares
      const old = previewBus
      old.gain.cancelScheduledValues(ctx.currentTime)
      old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.008)
      setTimeout(() => old.disconnect(), 80)
    }
    const bus = ctx.createGain()
    bus.gain.setValueAtTime(1, ctx.currentTime)
    bus.connect(masterGain)
    previewBus = bus
    playPerfectFanfare(ctx, bus)
  })
}

export function stopSfxPreview(): void {
  if (context === null || audioDisabled) return
  const ctx = ensureContext()
  if (ctx === null || previewBus === null) return
  const old = previewBus
  previewBus = null
  old.gain.cancelScheduledValues(ctx.currentTime)
  old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.004)
  setTimeout(() => old.disconnect(), 50)
}

export function playStuckCue(): void {
  safePlay((ctx) => {
    // whole-step D4 -> C4 mallet descent stays distinct from the stuck end stinger's rising G4 -> C5 -> E5 -> G5 phrase
    const boost = SFX_BOOST.stuck
    tone(ctx, { f: 293.66, type: 'triangle', dur: 0.11, vol: 0.085 * boost, attack: 0.008 })
    tone(ctx, { f: 261.63, type: 'triangle', dur: 0.22, vol: 0.09 * boost, at: 0.12, attack: 0.008 })
  })
}

function ensureBgmChain(ctx: AudioContext): BgmFusionChain | null {
  if (comp === null) return null
  if (bgmChain === null) {
    musicGain = ctx.createGain()
    musicGain.gain.value = musicAudibleGain()
    const musicCeiling = ctx.createBiquadFilter()
    musicCeiling.type = 'lowpass'
    musicCeiling.frequency.value = DEFAULT_BGM_TUNE.tone
    musicCeiling.Q.value = 0.5
    musicGain.connect(musicCeiling).connect(comp)
    bgmChain = makeBgmChain(ctx, musicGain, DEFAULT_BGM_TUNE.room)
  } else {
    syncChannelGains(ctx)
  }
  return bgmChain
}

function startBgmRun(loop: boolean): void {
  stopBgm()
  const ctx = ensureContext()
  if (ctx === null || audioDisabled || noiseBuffer === null) return
  const chain = ensureBgmChain(ctx)
  if (chain === null || musicAudibleGain() === 0) return
  stopSfxPreview()
  const noise = noiseBuffer
  const track = BGM_TRACK_MODULES[getSettings().bgmTrack]
  const run = makeRunChain(ctx, chain, DEFAULT_BGM_TUNE.room)
  bgmRun = run
  const spb = track.meta.stepsPerBeat
  const stepsPerBar = track.meta.beatsPerBar * spb
  const stepDur = 60 / track.meta.bpm / spb
  const startStep = loop ? 0 : Math.floor(track.meta.bars / 2) * stepsPerBar
  const endStep = loop ? Infinity : track.meta.bars * stepsPerBar
  let step = startStep
  let nextTime = ctx.currentTime + 0.04

  const tick = (): void => {
    if (bgmRun !== run || audioDisabled) return
    try {
      while (nextTime < ctx.currentTime + 0.35 && step < endStep) {
        track.scheduleStep(ctx, run.chain, noise, step, nextTime, DEFAULT_BGM_TUNE)
        step += 1
        nextTime += stepDur
      }
      if (!loop && step >= endStep && ctx.currentTime >= nextTime) {
        if (bgmTimer !== null) clearInterval(bgmTimer)
        bgmTimer = null
        bgmRun = null
        run.fadeOut(nextTime + 0.35, 0.12)
        setTimeout(() => run.dispose(), Math.max(0, (nextTime - ctx.currentTime + 1.2) * 1000))
      }
    } catch (error) {
      audioDisabled = true
      console.error('audio playback failed', error)
      stopBgm()
    }
  }

  tick()
  if (!audioDisabled && (loop || step < endStep)) {
    bgmTimer = setInterval(tick, 90)
  }
}

export function startBgm(): void {
  startBgmRun(true)
}

export function playBgmPreview(): void {
  startBgmRun(false)
}

export function stopBgm(): void {
  if (bgmTimer !== null) {
    clearInterval(bgmTimer)
    bgmTimer = null
  }
  if (bgmRun !== null) {
    const old = bgmRun
    bgmRun = null
    if (context !== null) {
      old.fadeOut(context.currentTime, 0.008)
      setTimeout(() => old.dispose(), 90)
    } else {
      old.dispose()
    }
  }
}

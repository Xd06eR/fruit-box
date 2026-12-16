import type { BgmChain, LeadVoice } from './types'

export const N = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12)

// Deterministic human jitter in [-1, 1]
export const jitter = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return (x - Math.floor(x)) * 2 - 1
}

// Seeded PRNG keeps pluck excitation, noise, and room IR reproducible across renders and plays.
function seededRandom(seed: number): () => number {
  let a = (seed >>> 0) || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashKey(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function makeNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const rand = seededRandom(0xf4b01)
  const len = Math.floor(ctx.sampleRate * 0.6)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = rand() * 2 - 1
  return buf
}

export function makeRoomIR(ctx: BaseAudioContext, seconds = 0.42): AudioBuffer {
  const rand = seededRandom(0xb6a44)
  const sr = ctx.sampleRate
  const len = Math.floor(sr * seconds)
  const ir = ctx.createBuffer(2, len, sr)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    let lp = 0
    let prev = 0
    for (let i = 0; i < len; i++) {
      const t = i / sr
      const white = rand() * 2 - 1
      lp = 0.72 * lp + 0.28 * white
      const banded = lp - prev * 0.35
      prev = lp
      d[i] = banded * Math.exp(-t * 10.5) * (i < 64 ? i / 64 : 1)
    }
  }
  return ir
}

export interface BgmFusionChain {
  dry: GainNode
  send: GainNode
  wet: GainNode
}

// Shared BGM fusion chain: 35 Hz high-pass -> gentle 2.5:1 glue compressor, with a parallel wooden-room reverb.
export function makeBgmChain(ctx: BaseAudioContext, dest: AudioNode, room = 0.28): BgmFusionChain {
  const dry = ctx.createGain()
  dry.gain.value = 1
  const send = ctx.createGain()
  send.gain.value = 1
  const hp = ctx.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 35
  hp.Q.value = 0.7
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -20
  glue.knee.value = 12
  glue.ratio.value = 2.5
  glue.attack.value = 0.015
  glue.release.value = 0.22
  const dryGain = ctx.createGain()
  dryGain.gain.value = 0.88
  const conv = ctx.createConvolver()
  conv.buffer = makeRoomIR(ctx)
  const wet = ctx.createGain()
  wet.gain.value = 0.9 * (room / 0.28)
  dry.connect(dryGain).connect(hp)
  send.connect(conv).connect(wet).connect(hp)
  hp.connect(glue).connect(dest)
  return { dry, send, wet }
}

export interface RunHandle {
  chain: BgmChain
  fadeOut: (at: number, timeConstant?: number) => void
  dispose: () => void
}

// Per-run chain with per-instrument room sends so every voice sits in one shared room.
export function makeRunChain(ctx: BaseAudioContext, bgmChain: BgmFusionChain, room = 0.28): RunHandle {
  const dry = ctx.createGain()
  const send = ctx.createGain()
  dry.gain.value = 1
  send.gain.value = 1
  dry.connect(bgmChain.dry)
  send.connect(bgmChain.send)
  const roomScale = room / 0.28
  const nodes: GainNode[] = [dry, send]
  const mkSend = (v: number): GainNode => {
    const g = ctx.createGain()
    g.gain.value = v * roomScale
    g.connect(send)
    nodes.push(g)
    return g
  }
  const chain: BgmChain = {
    dry,
    guitarSend: mkSend(0.62),
    leadSend: mkSend(0.40),
    bassSend: mkSend(0.08),
    drumSend: mkSend(0.32),
  }
  return {
    chain,
    fadeOut(at, timeConstant = 0.008) {
      for (const g of [dry, send]) {
        g.gain.cancelScheduledValues(at)
        g.gain.setTargetAtTime(0.0001, at, timeConstant)
      }
    },
    dispose() {
      for (const g of nodes) g.disconnect()
    },
  }
}

type VoiceDest = BgmChain | AudioNode

function isBgmChain(dest: VoiceDest): dest is BgmChain {
  return 'dry' in dest
}

function connectOut(node: AudioNode, dest: VoiceDest, sendKey: keyof Omit<BgmChain, 'dry'>): void {
  if (isBgmChain(dest)) {
    node.connect(dest.dry)
    node.connect(dest[sendKey])
  } else {
    node.connect(dest)
  }
}

// Audio-clock cleanup: fires on the rendering timeline in both live and OfflineAudioContext,
// unlike wall-clock setTimeout which can disconnect a panner mid-render.
function disconnectAfter(ctx: BaseAudioContext, node: AudioNode, at: number, tailSec: number): void {
  const clock = ctx.createConstantSource()
  clock.offset.value = 0
  clock.start(at)
  clock.stop(at + Math.max(0.05, tailSec))
  clock.onended = () => {
    clock.disconnect()
    node.disconnect()
  }
}

interface PluckOptions {
  damping?: number
  brightness?: number
  duration?: number
  bodyF?: number
  bodyCutoff?: number
  bodyDb?: number
  hpCutoff?: number
  rampMs?: number
  pan?: number
}

const pluckCache = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()
function cacheFor(ctx: BaseAudioContext): Map<string, AudioBuffer> {
  let m = pluckCache.get(ctx)
  if (!m) {
    m = new Map()
    pluckCache.set(ctx, m)
  }
  return m
}

// Acoustic plucked string: band-limited soft pick/finger excitation, frequency-dependent damping,
// RBJ wooden-body peaking EQ + optional high-pass, normalized peak 0.85 with click-free cosine tail.
export function getAcousticStringBuffer(ctx: BaseAudioContext, midi: number, opts: PluckOptions = {}): AudioBuffer {
  const {
    damping = 0.99,
    brightness = 2800,
    duration = 1.35,
    bodyF = 240,
    bodyCutoff = 3400,
    bodyDb = 2.5,
    hpCutoff = 0,
    rampMs = 2.5,
  } = opts
  const key = `${midi}:${damping}:${brightness}:${duration}:${bodyF}:${bodyCutoff}:${bodyDb}:${hpCutoff}:${rampMs}:${ctx.sampleRate}`
  const cache = cacheFor(ctx)
  const cached = cache.get(key)
  if (cached) return cached

  const sr = ctx.sampleRate
  const f = N(midi)
  const period = Math.max(2, Math.round(sr / f))
  const len = Math.floor(sr * duration)
  const buf = ctx.createBuffer(1, len, sr)
  const out = buf.getChannelData(0)

  const a = Math.exp((-2 * Math.PI * brightness) / sr)
  const rampLen = Math.max(1, Math.min(period, Math.floor(sr * (rampMs / 1000))))
  const rand = seededRandom(hashKey(key))
  let lp = 0
  for (let i = 0; i < period; i++) {
    const white = rand() * 2 - 1
    lp = (1 - a) * white + a * lp
    const fade = i < rampLen ? 0.5 * (1 - Math.cos((Math.PI * i) / rampLen)) : 1
    out[i] = lp * fade
  }
  for (let i = period; i < len; i++) {
    out[i] = damping * (0.56 * out[i - period] + 0.44 * out[i - period + 1])
  }

  const A = Math.pow(10, bodyDb / 40)
  const w0 = (2 * Math.PI * Math.min(bodyF, f * 2.2)) / sr
  const alpha = Math.sin(w0) / (2 * 0.9)
  const cw = Math.cos(w0)
  const b0 = (1 + alpha * A) / (1 + alpha / A)
  const b1 = (-2 * cw) / (1 + alpha / A)
  const b2 = (1 - alpha * A) / (1 + alpha / A)
  const a1 = (-2 * cw) / (1 + alpha / A)
  const a2 = (1 - alpha / A) / (1 + alpha / A)
  const ca = Math.exp((-2 * Math.PI * bodyCutoff) / sr)
  const ch = hpCutoff > 0 ? Math.exp((-2 * Math.PI * hpCutoff) / sr) : 0
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, topLp = 0, hpX = 0, hpY = 0
  for (let i = 0; i < len; i++) {
    const x0 = out[i]
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1; x1 = x0; y2 = y1; y1 = y0
    topLp = (1 - ca) * y0 + ca * topLp
    if (hpCutoff > 0) {
      hpY = ch * (hpY + topLp - hpX)
      hpX = topLp
      out[i] = hpY
    } else {
      out[i] = topLp
    }
  }

  let peak = 0
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]))
  const norm = peak > 0 ? 0.85 / peak : 1
  const fadeStart = len - Math.floor(sr * 0.025)
  for (let i = 0; i < len; i++) {
    const tail = i >= fadeStart ? 0.5 * (1 + Math.cos((Math.PI * (i - fadeStart)) / (len - fadeStart))) : 1
    out[i] = out[i] * norm * tail
  }
  cache.set(key, buf)
  return buf
}

export function schedulePluck(
  ctx: BaseAudioContext,
  dest: VoiceDest,
  midi: number,
  at: number,
  vol: number,
  opts: PluckOptions = {},
  sendKey: keyof Omit<BgmChain, 'dry'> = 'guitarSend',
): void {
  if (vol <= 0) return
  const startAt = Math.max(0, at)
  const src = ctx.createBufferSource()
  src.buffer = getAcousticStringBuffer(ctx, midi, opts)
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, startAt)
  const p = ctx.createStereoPanner()
  p.pan.setValueAtTime(opts.pan ?? 0, startAt)
  src.connect(g).connect(p)
  connectOut(p, dest, sendKey)
  src.start(startAt)
  src.stop(startAt + src.buffer.duration)
  src.onended = () => {
    src.disconnect()
    g.disconnect()
    p.disconnect()
  }
}

const STRUM_PANS = [-0.20, -0.07, 0.07, 0.20, 0.28]
const STRUM_VELS = [1.0, 0.95, 0.92, 0.88, 0.85]

export function scheduleStrum(
  ctx: BaseAudioContext,
  dest: BgmChain,
  chord: number[],
  at: number,
  vel: number,
  ringAmount = 1.0,
  stepIndex = 0,
): void {
  if (vel <= 0) return
  const damping = 0.968 + 0.011 * ringAmount
  for (let i = 0; i < chord.length; i++) {
    const t = at + i * (0.0032 + jitter(stepIndex * 7 + i) * 0.0008)
    schedulePluck(ctx, dest, chord[i], t, 0.082 * vel * STRUM_VELS[i % STRUM_VELS.length], {
      damping,
      brightness: 1900,
      duration: 0.95,
      bodyF: 250,
      bodyCutoff: 3400,
      hpCutoff: 180,
      rampMs: 6,
      pan: STRUM_PANS[i % STRUM_PANS.length],
    })
  }
}

export function scheduleUpStrum(
  ctx: BaseAudioContext,
  dest: BgmChain,
  chord: number[],
  at: number,
  vel: number,
  stepIndex = 0,
): void {
  if (vel <= 0) return
  const top = chord.slice(-3)
  for (let i = 0; i < top.length; i++) {
    const t = at + i * (0.0035 + jitter(stepIndex * 13 + i) * 0.0008)
    schedulePluck(ctx, dest, top[i], t, 0.046 * vel * (0.92 + i * 0.06), {
      damping: 0.974,
      brightness: 2300,
      duration: 0.65,
      bodyF: 260,
      bodyCutoff: 3800,
      hpCutoff: 200,
      rampMs: 4,
      pan: STRUM_PANS[(i + 2) % STRUM_PANS.length],
    })
  }
}

interface BassOptions {
  dur?: number
  pluck?: number
  brightness?: number
  bodyCutoff?: number
  pan?: number
}

export function scheduleBass(ctx: BaseAudioContext, dest: BgmChain, midi: number, at: number, vol: number, opts: BassOptions = {}): void {
  if (vol <= 0) return
  const f = N(midi)
  const dur = opts.dur ?? 0.32
  schedulePluck(ctx, dest, midi, at, (opts.pluck ?? 0.28) * vol, {
    damping: 0.972,
    brightness: opts.brightness ?? 1000,
    duration: Math.max(0.25, dur + 0.08),
    bodyF: 130,
    bodyCutoff: opts.bodyCutoff ?? 1000,
    pan: opts.pan ?? -0.08,
  }, 'bassSend')
  const p = ctx.createStereoPanner()
  p.pan.setValueAtTime(opts.pan ?? -0.08, at)
  connectOut(p, dest, 'bassSend')
  const layers = [
    { mul: 1, type: 'sine' as OscillatorType, v: 0.62, d: dur },
    { mul: 2, type: 'sine' as OscillatorType, v: 0.16, d: dur * 0.56 },
    { mul: 1, type: 'triangle' as OscillatorType, v: 0.18, d: dur * 0.7 },
  ]
  for (const L of layers) {
    const o = ctx.createOscillator()
    o.type = L.type
    o.frequency.setValueAtTime(f * L.mul * 1.012, at)
    o.frequency.exponentialRampToValueAtTime(f * L.mul, at + 0.025)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(vol * L.v, at + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, at + L.d)
    o.connect(g).connect(p)
    o.start(at)
    o.stop(at + L.d + 0.02)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  disconnectAfter(ctx, p, at, dur + 0.15)
}

interface NoiseHitSpec {
  type?: BiquadFilterType
  f?: number
  q?: number
  dur?: number
  vol?: number
  pan?: number
  attack?: number
}

export function scheduleNoiseHit(
  ctx: BaseAudioContext,
  noiseBuf: AudioBuffer,
  dest: VoiceDest,
  at: number,
  { type = 'highpass', f = 6500, q = 0.8, dur = 0.05, vol = 0.03, pan = 0, attack = 0.002 }: NoiseHitSpec,
  sendKey: keyof Omit<BgmChain, 'dry'> = 'drumSend',
): void {
  if (vol <= 0) return
  const startAt = Math.max(0, at)
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  const flt = ctx.createBiquadFilter()
  flt.type = type
  flt.frequency.setValueAtTime(f, startAt)
  flt.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, startAt)
  g.gain.exponentialRampToValueAtTime(vol, startAt + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur)
  const p = ctx.createStereoPanner()
  p.pan.setValueAtTime(pan, startAt)
  src.connect(flt).connect(g).connect(p)
  connectOut(p, dest, sendKey)
  src.start(startAt)
  src.stop(startAt + dur + 0.02)
  src.onended = () => {
    src.disconnect()
    flt.disconnect()
    g.disconnect()
    p.disconnect()
  }
}

export function scheduleLead(
  ctx: BaseAudioContext,
  dest: BgmChain,
  noiseBuf: AudioBuffer,
  midi: number,
  at: number,
  holdDur: number,
  vol: number,
  voice: LeadVoice = 'flute',
): void {
  if (vol <= 0) return
  const f = N(midi)
  const p = ctx.createStereoPanner()
  p.pan.setValueAtTime(0.12, at)
  connectOut(p, dest, 'leadSend')

  if (voice === 'celesta') {
    const ting = midi > 79 ? 0.55 : 0.85
    scheduleNoiseHit(ctx, noiseBuf, p, at, { type: 'bandpass', f: 2600, q: 1.0, dur: 0.012, vol: 0.010 * vol, pan: 0, attack: 0.003 }, 'leadSend')
    const layers = [
      { mul: 1, type: 'sine' as OscillatorType, dur: Math.max(0.42, holdDur + 0.24), v: 0.80, atk: 0.008 },
      { mul: 1, type: 'triangle' as OscillatorType, dur: 0.26, v: 0.20, atk: 0.009 },
      { mul: 4, type: 'sine' as OscillatorType, dur: 0.14, v: 0.13 * ting, atk: 0.004 },
    ]
    for (const L of layers) {
      const o = ctx.createOscillator()
      o.type = L.type
      o.frequency.setValueAtTime(f * L.mul, at)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.15 * vol * L.v), at + L.atk)
      g.gain.exponentialRampToValueAtTime(0.0001, at + L.dur)
      o.connect(g).connect(p)
      o.start(at)
      o.stop(at + L.dur + 0.02)
      o.onended = () => {
        o.disconnect()
        g.disconnect()
      }
    }
    disconnectAfter(ctx, p, at, Math.max(0.42, holdDur + 0.24) + 0.1)
    return
  }

  const vibDepth = holdDur < 0.38 ? 3.8 : 7.6
  const lfo = ctx.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.setValueAtTime(5.4, at)
  const lfoGain = ctx.createGain()
  lfoGain.gain.setValueAtTime(0, at)
  lfoGain.gain.linearRampToValueAtTime(vibDepth, at + Math.min(0.28, holdDur * 0.75))
  lfo.connect(lfoGain)
  lfo.start(at)
  lfo.stop(at + holdDur + 0.1)

  const layers = [
    { mul: 1, type: 'sine' as OscillatorType, v: 0.70 },
    { mul: 1, type: 'triangle' as OscillatorType, v: 0.20 },
    { mul: 2, type: 'sine' as OscillatorType, v: 0.12 },
    { mul: 3, type: 'sine' as OscillatorType, v: 0.035 },
    { mul: 4, type: 'sine' as OscillatorType, v: 0.016 },
  ]
  for (const L of layers) {
    const o = ctx.createOscillator()
    o.type = L.type
    o.frequency.setValueAtTime(f * L.mul, at)
    lfoGain.connect(o.detune)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(0.17 * vol * L.v, at + 0.022)
    g.gain.exponentialRampToValueAtTime(0.145 * vol * L.v, at + Math.max(0.03, holdDur - 0.03))
    g.gain.exponentialRampToValueAtTime(0.0001, at + holdDur + 0.07)
    o.connect(g).connect(p)
    o.start(at)
    o.stop(at + holdDur + 0.09)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  scheduleNoiseHit(ctx, noiseBuf, p, at, { type: 'bandpass', f: 2300, q: 1.4, dur: Math.max(0.05, holdDur * 0.85), vol: 0.010 * vol, pan: 0, attack: 0.025 }, 'leadSend')
  lfo.onended = () => {
    lfo.disconnect()
    lfoGain.disconnect()
    p.disconnect()
  }
}

export function scheduleKick(ctx: BaseAudioContext, noiseBuf: AudioBuffer, dest: BgmChain, at: number, vol: number): void {
  if (vol <= 0) return
  const o = ctx.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(105, at)
  o.frequency.exponentialRampToValueAtTime(52, at + 0.07)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol * 0.85, at + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16)
  o.connect(g)
  connectOut(g, dest, 'drumSend')
  o.start(at)
  o.stop(at + 0.18)
  o.onended = () => {
    o.disconnect()
    g.disconnect()
  }

  const shell = ctx.createOscillator()
  shell.type = 'triangle'
  shell.frequency.setValueAtTime(165, at)
  const sg = ctx.createGain()
  sg.gain.setValueAtTime(vol * 0.18, at)
  sg.gain.exponentialRampToValueAtTime(0.0001, at + 0.045)
  shell.connect(sg)
  connectOut(sg, dest, 'drumSend')
  shell.start(at)
  shell.stop(at + 0.06)
  shell.onended = () => {
    shell.disconnect()
    sg.disconnect()
  }

  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'lowpass', f: 380, dur: 0.025, vol: vol * 0.26, attack: 0.002 })
}

export function scheduleSnare(ctx: BaseAudioContext, noiseBuf: AudioBuffer, dest: BgmChain, at: number, vol: number): void {
  if (vol <= 0) return
  const v = vol * 0.88
  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'bandpass', f: 1700, q: 0.6, dur: 0.11, vol: v * 0.85, pan: 0.04 })
  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'highpass', f: 4200, dur: 0.075, vol: v * 0.32, pan: 0.06 })
  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'bandpass', f: 2800, q: 1.0, dur: 0.008, vol: v * 0.34, pan: 0.04 })
  for (const [freq, sv, dur] of [[185, 0.55, 0.065], [328, 0.30, 0.045]] as const) {
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(freq, at)
    const g = ctx.createGain()
    g.gain.setValueAtTime(v * sv, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(g)
    connectOut(g, dest, 'drumSend')
    o.start(at)
    o.stop(at + dur + 0.01)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
}

export function scheduleBrush(ctx: BaseAudioContext, noiseBuf: AudioBuffer, dest: BgmChain, at: number, vol: number): void {
  if (vol <= 0) return
  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'bandpass', f: 1500, q: 0.5, dur: 0.15, vol: vol * 0.55, pan: 0.04, attack: 0.006 })
  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'highpass', f: 3800, dur: 0.10, vol: vol * 0.22, pan: 0.06, attack: 0.004 })
}

export function scheduleHat(ctx: BaseAudioContext, noiseBuf: AudioBuffer, dest: BgmChain, at: number, vol: number, open = false): void {
  if (vol <= 0) return
  const dur = open ? 0.30 : 0.038
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  const hp = ctx.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.setValueAtTime(5000, at)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  const p = ctx.createStereoPanner()
  p.pan.setValueAtTime(open ? -0.06 : 0.12, at)
  hp.connect(g).connect(p)
  connectOut(p, dest, 'drumSend')
  const partials: AudioNode[] = []
  for (const [freq, q, v] of [[6300, 2.0, 1.0], [8900, 2.4, 0.75]] as const) {
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(freq, at)
    bp.Q.value = q
    const bg = ctx.createGain()
    bg.gain.setValueAtTime(v, at)
    src.connect(bp).connect(bg).connect(hp)
    partials.push(bp, bg)
  }
  src.start(at)
  src.stop(at + dur + 0.02)
  src.onended = () => {
    src.disconnect()
    hp.disconnect()
    g.disconnect()
    p.disconnect()
    for (const n of partials) n.disconnect()
  }
  if (open) {
    scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'bandpass', f: 4200, q: 0.8, dur: 0.28, vol: vol * 0.42, pan: -0.06, attack: 0.004 })
  }
}

export function scheduleShaker(ctx: BaseAudioContext, noiseBuf: AudioBuffer, dest: BgmChain, at: number, vol: number, pan = 0.18): void {
  if (vol <= 0) return
  scheduleNoiseHit(ctx, noiseBuf, dest, at, { type: 'bandpass', f: 3600, q: 1.1, dur: 0.055, vol, pan, attack: 0.008 })
}

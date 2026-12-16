import { describe, expect, it, vi } from 'vitest'

import { BGM_TRACKS } from '../bgmTracks'
import { makeBgmChain, makeNoiseBuffer, makeRunChain } from './toolkit'
import { BGM_TRACK_MODULES } from './tracks'
import { DEFAULT_BGM_TUNE } from './types'
import type { BgmChain } from './types'

interface ScheduledOsc {
  type: string
  freq: number
  start: number
}

interface ScheduledPluck {
  start: number
  duration: number
}

function guardTime(t: number): void {
  if (!Number.isFinite(t) || t < 0) throw new RangeError(`Invalid WebAudio time: ${t}`)
}

function fakeParam() {
  let lastTime = -Infinity
  const guardOrder = (t: number): void => {
    guardTime(t)
    if (t < lastTime) throw new RangeError(`Automation time moved backwards: ${t} < ${lastTime}`)
    lastTime = t
  }
  return {
    value: 1,
    setValueAtTime: vi.fn((v: number, t: number) => {
      if (!Number.isFinite(v)) throw new RangeError(`Invalid AudioParam value: ${v}`)
      guardOrder(t)
    }),
    linearRampToValueAtTime: vi.fn((v: number, t: number) => {
      if (!Number.isFinite(v)) throw new RangeError(`Invalid AudioParam value: ${v}`)
      guardOrder(t)
    }),
    exponentialRampToValueAtTime: vi.fn((v: number, t: number) => {
      if (!Number.isFinite(v) || v <= 0) throw new RangeError(`Exponential ramp target must be > 0, got ${v}`)
      guardOrder(t)
    }),
    setTargetAtTime: vi.fn((v: number, t: number) => {
      if (!Number.isFinite(v)) throw new RangeError(`Invalid AudioParam value: ${v}`)
      guardOrder(t)
    }),
    cancelScheduledValues: vi.fn((t: number) => guardTime(t)),
  }
}

function fakeAudioContext() {
  const oscillators: ScheduledOsc[] = []
  const sources: ScheduledPluck[] = []
  const ctx = {
    sampleRate: 44100,
    createGain: () => ({
      gain: fakeParam(),
      connect: (dest: unknown) => dest,
      disconnect: vi.fn(),
    }),
    createStereoPanner: () => ({
      pan: fakeParam(),
      connect: (dest: unknown) => dest,
      disconnect: vi.fn(),
    }),
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: fakeParam(),
      Q: { value: 1 },
      connect: (dest: unknown) => dest,
      disconnect: vi.fn(),
    }),
    createOscillator: () => {
      const rec: ScheduledOsc = { type: 'sine', freq: 0, start: -1 }
      oscillators.push(rec)
      return {
        get type() { return rec.type },
        set type(v: string) { rec.type = v },
        frequency: Object.assign(fakeParam(), {
          setValueAtTime: (f: number) => {
            if (!Number.isFinite(f) || f <= 0) throw new RangeError(`Invalid frequency ${f}`)
            rec.freq = f
          },
        }),
        detune: { value: 0 },
        connect: (dest: unknown) => dest,
        disconnect: vi.fn(),
        start: (at: number) => { guardTime(at); rec.start = at },
        stop: (at: number) => { guardTime(at); if (at < rec.start) throw new RangeError('stop before start') },
        onended: null,
      }
    },
    createBufferSource: () => {
      let buf: { duration: number } | null = null
      const rec: ScheduledPluck = { start: -1, duration: 0 }
      sources.push(rec)
      return {
        set buffer(b: { duration: number } | null) { buf = b },
        get buffer() { return buf },
        connect: (dest: unknown) => dest,
        disconnect: vi.fn(),
        start: (at: number) => {
          guardTime(at)
          rec.start = at
          rec.duration = buf?.duration ?? 0
        },
        stop: (at: number) => { guardTime(at); if (at < rec.start) throw new RangeError('stop before start') },
        onended: null,
      }
    },
    createConstantSource: () => ({
      offset: { value: 0 },
      connect: (dest: unknown) => dest,
      disconnect: vi.fn(),
      start: (at: number) => guardTime(at),
      stop: (at: number) => guardTime(at),
      onended: null,
    }),
    createConvolver: () => ({ buffer: null, connect: (dest: unknown) => dest, disconnect: vi.fn() }),
    createDynamicsCompressor: () => ({
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
      connect: (dest: unknown) => dest,
      disconnect: vi.fn(),
    }),
    createBuffer: (_channels: number, length: number, sr: number) => ({
      duration: length / sr,
      getChannelData: () => new Float32Array(length),
    }),
  }
  return { ctx: ctx as unknown as BaseAudioContext, oscillators, sources }
}

describe('BGM track modules', () => {
  it('registers every Settings track with matching metadata and a danceable 4/4 tempo', () => {
    expect(Object.keys(BGM_TRACK_MODULES).sort()).toEqual(BGM_TRACKS.map((t) => t.id).sort())
    for (const track of BGM_TRACKS) {
      const mod = BGM_TRACK_MODULES[track.id]
      expect(mod.meta.id).toBe(track.id)
      expect(mod.meta.name).toBe(track.label)
      expect(mod.meta.beatsPerBar).toBe(4)
      expect(mod.meta.stepsPerBeat).toBe(2)
      expect(mod.meta.bpm).toBeGreaterThanOrEqual(128)
      expect(mod.meta.bpm).toBeLessThanOrEqual(136)
      expect(mod.meta.bars).toBeGreaterThanOrEqual(8)
    }
  })

  it.each(BGM_TRACKS.map((t) => [t.id] as const))(
    'schedules identical lead and accompaniment notes across loop 1 and loop 2 for %s',
    (id) => {
      const { ctx, oscillators, sources } = fakeAudioContext()
      const mod = BGM_TRACK_MODULES[id]
      const spb = mod.meta.stepsPerBeat
      const stepDur = 60 / mod.meta.bpm / spb
      const totalSteps = mod.meta.bars * mod.meta.beatsPerBar * spb
      const bgm = makeBgmChain(ctx, ctx.createGain(), DEFAULT_BGM_TUNE.room)
      const run = makeRunChain(ctx, bgm, DEFAULT_BGM_TUNE.room)
      const noise = makeNoiseBuffer(ctx)

      for (let s = 0; s < totalSteps * 2; s++) {
        mod.scheduleStep(ctx, run.chain, noise, s, s * stepDur, DEFAULT_BGM_TUNE)
      }

      const loop1Osc = oscillators.filter((o) => o.start < totalSteps * stepDur - 1e-6)
      const loop2Osc = oscillators.filter((o) => o.start >= totalSteps * stepDur - 1e-6 && o.start < totalSteps * 2 * stepDur - 1e-6)
      const loop1Plucks = sources.filter((p) => p.start < totalSteps * stepDur - 1e-6)
      const loop2Plucks = sources.filter((p) => p.start >= totalSteps * stepDur - 1e-6 && p.start < totalSteps * 2 * stepDur - 1e-6)

      expect(loop1Plucks.length).toBeGreaterThan(16)
      expect(loop1Osc.length).toBeGreaterThan(16)
      expect(loop2Plucks.length).toBe(loop1Plucks.length)
      expect(loop2Osc.length).toBe(loop1Osc.length)

      const normalizeOsc = (list: ScheduledOsc[], offset: number) =>
        list.map((o) => ({ type: o.type, freq: +o.freq.toFixed(4), at: +(o.start - offset).toFixed(5) }))
      expect(normalizeOsc(loop2Osc, totalSteps * stepDur)).toEqual(normalizeOsc(loop1Osc, 0))

      const normalizePlucks = (list: ScheduledPluck[], offset: number) =>
        list.map((p) => ({ duration: +p.duration.toFixed(5), at: +(p.start - offset).toFixed(5) }))
      expect(normalizePlucks(loop2Plucks, totalSteps * stepDur)).toEqual(normalizePlucks(loop1Plucks, 0))
    },
  )

  it('keeps leadSend active on every track in both loops', () => {
    const { ctx } = fakeAudioContext()
    const noise = makeNoiseBuffer(ctx)
    for (const track of BGM_TRACKS) {
      const mod = BGM_TRACK_MODULES[track.id]
      const stepDur = 60 / mod.meta.bpm / mod.meta.stepsPerBeat
      const totalSteps = mod.meta.bars * mod.meta.beatsPerBar * mod.meta.stepsPerBeat
      for (const loopOffset of [0, totalSteps]) {
        const leadTargets: unknown[] = []
        const leadSend = ctx.createGain()
        const basePanner = ctx.createStereoPanner.bind(ctx)
        const pannerSpy = vi.spyOn(ctx, 'createStereoPanner').mockImplementation(() => {
          const panner = basePanner()
          const origConnect = panner.connect.bind(panner)
          panner.connect = ((dest: AudioNode) => {
            if (dest === leadSend) leadTargets.push(panner)
            return origConnect(dest)
          }) as typeof panner.connect
          return panner
        })
        const chain: BgmChain = {
          dry: ctx.createGain(),
          guitarSend: ctx.createGain(),
          leadSend,
          bassSend: ctx.createGain(),
          drumSend: ctx.createGain(),
        }
        for (let s = 0; s < totalSteps; s++) {
          mod.scheduleStep(ctx, chain, noise, loopOffset + s, s * stepDur, DEFAULT_BGM_TUNE)
        }
        pannerSpy.mockRestore()
        expect(leadTargets.length, `${track.id} loop at ${loopOffset}`).toBeGreaterThan(8)
      }
    }
  })

  it('schedules a mid-loop window starting at audio time 0 without negative-time errors', () => {
    const { ctx } = fakeAudioContext()
    const noise = makeNoiseBuffer(ctx)
    for (const track of BGM_TRACKS) {
      const mod = BGM_TRACK_MODULES[track.id]
      const bgm = makeBgmChain(ctx, ctx.createGain(), DEFAULT_BGM_TUNE.room)
      const run = makeRunChain(ctx, bgm, DEFAULT_BGM_TUNE.room)
      const stepDur = 60 / mod.meta.bpm / mod.meta.stepsPerBeat
      const midStep = Math.floor((mod.meta.bars / 2) * mod.meta.beatsPerBar * mod.meta.stepsPerBeat)
      for (let s = 0; s < 16; s++) {
        expect(() => mod.scheduleStep(ctx, run.chain, noise, midStep + s, s * stepDur, DEFAULT_BGM_TUNE)).not.toThrow()
      }
    }
  })
})

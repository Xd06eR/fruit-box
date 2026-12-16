import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'

function stubAudioContext(ctor: unknown, storedSettings?: Record<string, unknown>): void {
  vi.stubGlobal('window', {
    AudioContext: ctor,
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
  })
  vi.stubGlobal('localStorage', {
    getItem: () => (storedSettings ? JSON.stringify(storedSettings) : null),
    setItem: () => {},
  })
  vi.stubGlobal('document', {
    documentElement: { dataset: {}, style: { setProperty: () => {} } },
    body: { style: { setProperty: () => {} } },
  })
}

interface FakeParam {
  value: number
  setValueAtTime: ReturnType<typeof vi.fn>
  linearRampToValueAtTime: ReturnType<typeof vi.fn>
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>
  setTargetAtTime: ReturnType<typeof vi.fn>
  cancelScheduledValues: ReturnType<typeof vi.fn>
}
function fakeParam(initial = 1): FakeParam {
  let current = initial
  let lastTime = -Infinity
  const guard = (v: number, t: number) => {
    if (!Number.isFinite(v) || !Number.isFinite(t) || t < 0) {
      throw new RangeError(`Invalid AudioParam automation: value=${v}, time=${t}`)
    }
    if (t < lastTime) throw new RangeError(`Automation time moved backwards: ${t} < ${lastTime}`)
    lastTime = t
    current = v
  }
  return {
    get value() { return current },
    set value(v: number) { current = v },
    setValueAtTime: vi.fn((v: number, t: number) => { guard(v, t) }),
    linearRampToValueAtTime: vi.fn((v: number, t: number) => { guard(v, t) }),
    exponentialRampToValueAtTime: vi.fn((v: number, t: number) => {
      if (v <= 0) throw new RangeError(`Exponential ramp target must be > 0, got ${v}`)
      guard(v, t)
    }),
    setTargetAtTime: vi.fn((v: number, t: number) => { guard(v, t) }),
    cancelScheduledValues: vi.fn((t: number) => {
      if (!Number.isFinite(t) || t < 0) throw new RangeError(`Invalid cancel time ${t}`)
    }),
  }
}

interface FakeNode {
  connect: ReturnType<typeof vi.fn>
  disconnect: ReturnType<typeof vi.fn>
}

function connectable(): FakeNode {
  return {
    connect: vi.fn((dest: unknown) => dest),
    disconnect: vi.fn(),
  }
}

function stubRunningContext(currentTime = 2) {
  const oscillators: (FakeNode & { type: string; frequency: FakeParam; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended: null | (() => void) })[] = []
  const gains: (FakeNode & { gain: FakeParam })[] = []
  const sources: (FakeNode & { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended: null | (() => void) })[] = []
  const filters: (FakeNode & { type: string; frequency: FakeParam; Q: { value: number } })[] = []
  const compressors: (FakeNode & { threshold: { value: number }; knee: { value: number }; ratio: { value: number }; attack: { value: number }; release: { value: number } })[] = []
  let masterGain: (FakeNode & { gain: FakeParam }) | undefined

  const Ctor = vi.fn(function (this: unknown): unknown {
    return {
      state: 'running',
      currentTime,
      sampleRate: 48000,
      destination: {},
      createDynamicsCompressor: () => {
        const comp = {
          threshold: { value: 0 },
          knee: { value: 0 },
          ratio: { value: 0 },
          attack: { value: 0 },
          release: { value: 0 },
          ...connectable(),
        }
        compressors.push(comp)
        return comp
      },
      createBuffer: (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
      createBufferSource: () => {
        const src = { buffer: null, ...connectable(), start: vi.fn(), stop: vi.fn(), onended: null as null | (() => void) }
        sources.push(src)
        return src
      },
      createBiquadFilter: () => {
        const filter = { type: 'lowpass', frequency: fakeParam(), Q: { value: 1 }, ...connectable() }
        filters.push(filter)
        return filter
      },
      createOscillator: () => {
        const osc = {
          type: 'sine',
          frequency: fakeParam(),
          detune: { value: 0 },
          ...connectable(),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null as null | (() => void),
        }
        oscillators.push(osc)
        return osc
      },
      createStereoPanner: () => ({ pan: fakeParam(), ...connectable() }),
      createConstantSource: () => ({ offset: { value: 0 }, ...connectable(), start: vi.fn(), stop: vi.fn(), onended: null }),
      createConvolver: () => ({ buffer: null, ...connectable() }),
      createGain: () => {
        const gain = { gain: fakeParam(), ...connectable() }
        gains.push(gain)
        if (!masterGain) masterGain = gain
        return gain
      },
    }
  })

  return { Ctor, oscillators, gains, sources, filters, compressors, getMasterGain: () => masterGain }
}

function previewBusCount(ctx: ReturnType<typeof stubRunningContext>): number {
  const master = ctx.getMasterGain()
  return ctx.gains.filter((g) => g.connect.mock.calls.some(([dest]) => dest === master)).length
}

describe('sound', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('stays silent without throwing when AudioContext is unavailable', async () => {
    stubAudioContext(undefined)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playButtonVoice, playClear, playInvalid, playToolVoice, playEndStinger, playStuckCue, playSfxPreview } = await import('./sound')
    expect(() => {
      playButtonVoice('paperBtn')
      playClear()
      playInvalid()
      playToolVoice('undo')
      playEndStinger('perfect', true)
      playStuckCue()
      playSfxPreview()
    }).not.toThrow()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('logs once, latches disabled, and never throws when AudioContext construction fails', async () => {
    const ctor = vi.fn(() => {
      throw new DOMException('No audio output device', 'NotSupportedError')
    })
    stubAudioContext(ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playButtonVoice, playClear } = await import('./sound')

    expect(() => {
      playButtonVoice('paperBtn')
      playClear()
    }).not.toThrow()
    expect(ctor).toHaveBeenCalledTimes(1)
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('audio init failed')
  })

  it('latches disabled without throwing when node scheduling fails', async () => {
    const ctx = stubRunningContext(0)
    const baseCtor = ctx.Ctor.getMockImplementation()
    let firstStart: Mock<() => void> | undefined
    ctx.Ctor.mockImplementation(function (this: unknown): unknown {
      const context = baseCtor?.call(this) as Record<string, unknown>
      const origCreateOsc = context.createOscillator as () => { start: () => void }
      let calls = 0
      context.createOscillator = () => {
        const osc = origCreateOsc()
        if (calls++ === 0) {
          const throwingStart = (): void => {
            throw new DOMException('Context closed', 'InvalidStateError')
          }
          firstStart = vi.fn<() => void>(throwingStart)
          osc.start = firstStart
        }
        return osc
      }
      return context
    })
    stubAudioContext(ctx.Ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playButtonVoice, playInvalid } = await import('./sound')

    expect(() => {
      playButtonVoice('paperBtn')
      playInvalid()
      playButtonVoice('paperBtn')
    }).not.toThrow()
    expect(ctx.oscillators).toHaveLength(1)
    expect(firstStart).toHaveBeenCalledTimes(1)
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('audio playback failed')
    expect((errorSpy.mock.calls[0]?.[1] as DOMException).name).toBe('InvalidStateError')
  })

  it('logs a rejected resume without an unhandled rejection or throwing into callers', async () => {
    const ctx = stubRunningContext(0)
    ctx.Ctor.mockImplementation(function (this: unknown): unknown {
      return {
        state: 'suspended',
        resume: () => Promise.reject(new DOMException('Not allowed', 'NotAllowedError')),
        currentTime: 0,
        sampleRate: 48000,
        destination: {},
        createDynamicsCompressor: () => ({
          threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 }, connect: () => ({}),
        }),
        createBuffer: () => ({ getChannelData: () => new Float32Array(4) }),
        createBufferSource: () => ({ buffer: null, ...connectable(), start: () => {}, stop: () => {} }),
        createBiquadFilter: () => ({ type: 'lowpass', frequency: fakeParam(), Q: { value: 1 }, ...connectable() }),
        createOscillator: () => ({
          type: 'sine',
          frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          ...connectable(),
          start: () => {},
          stop: () => {},
        }),
        createGain: () => ({ gain: fakeParam(), ...connectable() }),
      }
    })
    stubAudioContext(ctx.Ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playButtonVoice } = await import('./sound')

    expect(() => playButtonVoice('paperBtn')).not.toThrow()
    await new Promise((r) => setTimeout(r, 0))
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('audio resume failed')
  })

  it('routes voices through per-voice gain into the master bus at 0.8 from the very first sample', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { playButtonVoice } = await import('./sound')

    playButtonVoice('paperBtn')
    const master = ctx.getMasterGain()
    const voiceGain = ctx.gains[1]
    const snap = ctx.sources[0]
    expect(ctx.compressors).toHaveLength(1)
    expect(master?.gain.setValueAtTime).not.toHaveBeenCalled()
    expect(master?.gain.cancelScheduledValues).not.toHaveBeenCalled()
    expect(master?.gain.value).toBe(0.8)
    expect(master?.connect).toHaveBeenCalledWith(ctx.compressors[0])
    expect(master?.gain.setTargetAtTime).not.toHaveBeenCalled()
    expect(snap?.connect).toHaveBeenCalledWith(ctx.filters[0])
    expect(ctx.filters[0]?.connect).toHaveBeenCalledWith(voiceGain)
    expect(voiceGain?.connect).toHaveBeenCalledWith(master)
  })

  it('disconnects oscillator, buffer source, filter, and gain nodes when playback ends', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playClear } = await import('./sound')

    playClear()
    const osc = ctx.oscillators[0]
    const src = ctx.sources[0]
    const filter = ctx.filters[0]
    const oscGain = ctx.gains[2]
    const noiseGain = ctx.gains[1]

    osc?.onended?.()
    src?.onended?.()
    expect(osc?.disconnect).toHaveBeenCalledTimes(1)
    expect(oscGain?.disconnect).toHaveBeenCalledTimes(1)
    expect(src?.disconnect).toHaveBeenCalledTimes(1)
    expect(filter?.disconnect).toHaveBeenCalledTimes(1)
    expect(noiseGain?.disconnect).toHaveBeenCalledTimes(1)
  })

  it('schedules the fixed two-pip orchard clear resolving G6 to C7', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { playClear } = await import('./sound')

    playClear()
    expect(ctx.oscillators).toHaveLength(4)
    expect(ctx.sources).toHaveLength(2)
    expect(ctx.filters).toHaveLength(2)

    const pip1Body = ctx.oscillators[0]
    expect(pip1Body?.type).toBe('triangle')
    expect(pip1Body?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(1567.98, 5), 2)
    expect(pip1Body?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(1460, 5), expect.closeTo(2.038, 6))
    expect(pip1Body?.start).toHaveBeenCalledWith(2)
    expect(ctx.oscillators[1]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(1567.98, 5), 2)

    const pip2Body = ctx.oscillators[2]
    expect(pip2Body?.type).toBe('triangle')
    expect(pip2Body?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(2093, 5), expect.closeTo(2.032, 6))
    expect(pip2Body?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(1920, 5), expect.closeTo(2.087, 6))
    expect(pip2Body?.start).toHaveBeenCalledWith(expect.closeTo(2.032, 6))
    expect(pip2Body?.stop).toHaveBeenCalledWith(expect.closeTo(2.107, 6))
    expect(ctx.oscillators[3]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(2093, 5), expect.closeTo(2.032, 6))

    expect(ctx.filters[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(3400, 5), 2)
    expect(ctx.filters[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(2200, 5), expect.closeTo(2.007, 6))
    expect(ctx.filters[1]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(3800, 5), expect.closeTo(2.032, 6))
    expect(ctx.filters[1]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(2500, 5), expect.closeTo(2.039, 6))
    expect(ctx.filters[0]?.Q.value).toBe(0.9)
    expect(ctx.filters[1]?.Q.value).toBe(0.9)
    expect(ctx.sources[1]?.start).toHaveBeenCalledWith(expect.closeTo(2.032, 6))

    const pipVols = [0.048, 0.105, 0.075, 0.048, 0.11, 0.08].map((v) => v * 3.2)
    for (const [i, vol] of pipVols.entries()) {
      const t0 = i < 3 ? 2 : 2.032
      expect(ctx.gains[i + 1]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(vol, expect.closeTo(t0 + 0.002, 6))
    }
  })

  it('schedules the tuned invalid knock phone edge at 748 -> 506 Hz', async () => {
    const ctx = stubRunningContext(1)
    stubAudioContext(ctx.Ctor)
    const { playInvalid } = await import('./sound')

    playInvalid()
    expect(ctx.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(231, 5), 1)
    const edge = ctx.oscillators[1]
    expect(edge?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(748, 5), 1)
    expect(edge?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(506, 5), expect.closeTo(1.045, 6))
    expect(ctx.gains[1]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.095 * 2.4, expect.closeTo(1.003, 6))
    expect(ctx.gains[3]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.032 * 2.4, expect.closeTo(1.003, 6))
  })

  it('schedules the wooden double-clack on primaryWood, woodPill, and cardTarget', async () => {
    const ctx = stubRunningContext(1)
    stubAudioContext(ctx.Ctor)
    const { playButtonVoice } = await import('./sound')

    playButtonVoice('primaryWood')
    expect(ctx.oscillators).toHaveLength(3)
    expect(ctx.sources).toHaveLength(2)
    expect(ctx.filters).toHaveLength(2)

    const ka = ctx.oscillators[0]
    expect(ka?.type).toBe('triangle')
    expect(ka?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(217, 5), 1)
    expect(ka?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(131.75, 5), expect.closeTo(1.042, 6))
    expect(ctx.gains[1]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.15 * 2.6, expect.closeTo(1.004, 6))

    const body = ctx.oscillators[1]
    expect(body?.type).toBe('sine')
    expect(body?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(116.25, 5), 1)

    expect(ctx.filters[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(2500, 5), 1)
    expect(ctx.filters[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(1500, 5), expect.closeTo(1.014, 6))
    expect(ctx.filters[0]?.Q.value).toBe(0.9)

    const takNoise = ctx.filters[1]
    expect(takNoise?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(3375, 5), expect.closeTo(1.048, 6))
    expect(takNoise?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(2125, 5), expect.closeTo(1.07, 6))
    expect(ctx.gains[4]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(0.0493 * 2.6, 5), expect.closeTo(1.05, 6))

    const takBody = ctx.oscillators[2]
    expect(takBody?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(186, 5), expect.closeTo(1.048, 6))
    expect(takBody?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(124, 5), expect.closeTo(1.076, 6))

    ctx.oscillators.length = 0
    ctx.sources.length = 0
    ctx.filters.length = 0
    playButtonVoice('woodPill')
    expect(ctx.oscillators).toHaveLength(3)
    expect(ctx.sources).toHaveLength(2)
    expect(ctx.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(238, 5), 1)
    expect(ctx.oscillators[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(144.5, 5), expect.closeTo(1.042, 6))
    expect(ctx.oscillators[2]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(204, 5), expect.closeTo(1.048, 6))

    ctx.oscillators.length = 0
    ctx.sources.length = 0
    ctx.filters.length = 0
    playButtonVoice('cardTarget')
    expect(ctx.oscillators).toHaveLength(4)
    expect(ctx.sources).toHaveLength(2)
    expect(ctx.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(182, 5), 1)
    expect(ctx.oscillators[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(110.5, 5), expect.closeTo(1.042, 6))
    expect(ctx.filters[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(2200, 5), 1)
    const cardChime = ctx.oscillators[3]
    expect(cardChime?.type).toBe('sine')
    expect(cardChime?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(659.25, 5), expect.closeTo(1.04, 6))
    expect(ctx.gains.at(-1)?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.047, expect.closeTo(1.043, 6))
  })

  it('keeps single-click button families on their clickSynth voices', async () => {
    const ctx = stubRunningContext(1)
    stubAudioContext(ctx.Ctor)
    const { playButtonVoice } = await import('./sound')

    playButtonVoice('primaryWood')
    expect(ctx.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(217, 5), 1)

    ctx.oscillators.length = 0
    ctx.sources.length = 0
    playButtonVoice('heroDisc')
    expect(ctx.oscillators).toHaveLength(2)
    expect(ctx.sources).toHaveLength(1)
    expect(ctx.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(460, 5), 1)
    expect(ctx.oscillators[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(680, 5), expect.closeTo(1 + 0.07 * 0.95, 6))
    expect(ctx.oscillators[1]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(230, 5), 1)
    expect(ctx.oscillators[1]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(340, 5), expect.closeTo(1 + 0.07 * 0.95 * 0.7, 6))

    for (const family of ['paperBtn', 'iconBtn', 'ghostPill', 'selectRow'] as const) {
      ctx.oscillators.length = 0
      ctx.sources.length = 0
      playButtonVoice(family)
      expect(ctx.oscillators).toHaveLength(2)
      expect(ctx.sources).toHaveLength(1)
    }
  })

  it('schedules Undo/Hint tails and the step-down mid-game stuck cue', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playToolVoice, playStuckCue } = await import('./sound')

    playToolVoice('undo')
    const rewind = ctx.oscillators.find((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - 280) < 1e-4))
    expect(rewind).toBeDefined()
    expect(rewind?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(560, 5), expect.closeTo(0.13, 6))
    const rewindGain = ctx.gains.find((g) => rewind?.connect.mock.calls.some(([dest]) => dest === g))
    expect(rewindGain?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.045 * 2.2, expect.closeTo(0.023, 6))

    playToolVoice('hint')
    const hint = ctx.oscillators.find((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - 659.25) < 1e-4))
    expect(hint).toBeDefined()
    const hintGain = ctx.gains.find((g) => hint?.connect.mock.calls.some(([dest]) => dest === g))
    expect(hintGain?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.05 * 2.2, expect.closeTo(0.033, 6))

    ctx.oscillators.length = 0
    ctx.gains.length = 0
    playStuckCue()
    const stuckFirst = ctx.oscillators[0]
    const stuckSecond = ctx.oscillators[1]
    expect(stuckFirst?.type).toBe('triangle')
    expect(stuckFirst?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(293.66, 5), 0)
    expect(stuckSecond?.type).toBe('triangle')
    expect(stuckSecond?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(261.63, 5), expect.closeTo(0.12, 6))
    expect(ctx.gains[0]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.085, expect.closeTo(0.008, 6))
    expect(ctx.gains[1]?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.09, expect.closeTo(0.128, 6))
  })

  it('plays the shared congratulatory mallet rise over C5 + C4 for both over and stuck endings', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playEndStinger } = await import('./sound')

    playEndStinger('over', false)
    expect(ctx.oscillators).toHaveLength(18)
    expect(ctx.sources).toHaveLength(5)

    const overStarts = [0, 3, 6, 9, 12, 15].map((i) => ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[0])
    const overTimes = [0, 3, 6, 9, 12, 15].map((i) => ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[1])
    expect(overStarts.map((f) => Number(f?.toFixed(2)))).toEqual([392, 523.25, 659.25, 783.99, 523.25, 261.63])
    for (const [i, t] of [0, 0.09, 0.18, 0.28, 0.28, 0.28].entries()) {
      expect(overTimes[i]).toBeCloseTo(t, 6)
    }
    const g5Gain = ctx.gains.find((g) => ctx.oscillators[9]?.connect.mock.calls.some(([dest]) => dest === g))
    expect(g5Gain?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.1 * 1.05, expect.closeTo(0.286, 6))
    expect(ctx.oscillators[9]?.stop).toHaveBeenCalledWith(expect.closeTo(0.58, 6))

    ctx.oscillators.length = 0
    ctx.sources.length = 0
    playEndStinger('stuck', false)
    const stuckStarts = [0, 3, 6, 9, 12, 15].map((i) => ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[0])
    expect(stuckStarts.map((f) => Number(f?.toFixed(2)))).toEqual([392, 523.25, 659.25, 783.99, 523.25, 261.63])
    expect(ctx.oscillators.some((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - 329.63) < 1e-4))).toBe(false)
  })

  it('plays the grand seven-note perfect ascent with C-major chord ring and no crown by default', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playEndStinger } = await import('./sound')

    playEndStinger('perfect', false)
    expect(ctx.oscillators).toHaveLength(30)
    expect(ctx.sources).toHaveLength(11)

    const ascentIdx = [0, 3, 6, 9, 12, 15, 18]
    const ascentFreqs = ascentIdx.map((i) => Number(ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[0]?.toFixed(2)))
    expect(ascentFreqs).toEqual([523.25, 698.46, 783.99, 1046.5, 1318.51, 1567.98, 2093])
    const ascentTimes = ascentIdx.map((i) => ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[1])
    for (const [i, t] of [0, 0.1, 0.2, 0.3, 0.42, 0.52, 0.62].entries()) {
      expect(ascentTimes[i]).toBeCloseTo(t, 6)
    }
    const c7Gain = ctx.gains.find((g) => ctx.oscillators[18]?.connect.mock.calls.some(([dest]) => dest === g))
    expect(c7Gain?.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.11 * 1.05, expect.closeTo(0.626, 6))
    expect(ctx.oscillators[18]?.stop).toHaveBeenCalledWith(expect.closeTo(0.98, 6))

    const chordFreqs = [21, 24, 27].map((i) => Number(ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[0]?.toFixed(2)))
    expect(chordFreqs).toEqual([523.25, 659.25, 783.99])
    expect(ctx.filters.at(-1)?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(2600, 5), expect.closeTo(0.62, 6))
    expect(ctx.filters.at(-1)?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(5200, 5), expect.closeTo(0.9, 6))
    expect(ctx.oscillators.some((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - 2637) < 1e-4))).toBe(false)
  })

  it('crowns any new best with E6-G6-C7-E7 in clean air after the base stinger', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playEndStinger } = await import('./sound')

    playEndStinger('over', true)
    expect(ctx.oscillators).toHaveLength(30)
    const overCrownIdx = [18, 21, 24, 27]
    expect(overCrownIdx.map((i) => Number(ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[0]?.toFixed(2)))).toEqual([1318.51, 1567.98, 2093, 2637])
    for (const [i, t] of [0.5, 0.565, 0.63, 0.695].entries()) {
      expect(ctx.oscillators[overCrownIdx[i] ?? 0]?.start).toHaveBeenCalledWith(expect.closeTo(t, 6))
    }

    ctx.oscillators.length = 0
    playEndStinger('perfect', true)
    expect(ctx.oscillators).toHaveLength(42)
    const perfectCrownIdx = [30, 33, 36, 39]
    expect(perfectCrownIdx.map((i) => Number(ctx.oscillators[i]?.frequency.setValueAtTime.mock.calls[0]?.[0]?.toFixed(2)))).toEqual([1318.51, 1567.98, 2093, 2637])
    for (const [i, t] of [0.88, 0.945, 1.01, 1.075].entries()) {
      expect(ctx.oscillators[perfectCrownIdx[i] ?? 0]?.start).toHaveBeenCalledWith(expect.closeTo(t, 6))
    }
  })

  it('plays the pure perfect fanfare on a preview bus that fades out and replaces the previous preview', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { playSfxPreview } = await import('./sound')

    playSfxPreview()
    const master = ctx.getMasterGain()
    expect(ctx.oscillators).toHaveLength(30)
    expect(ctx.oscillators.some((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - 2637) < 1e-4))).toBe(false)

    const previewBuses = () => ctx.gains.filter((g) => g.connect.mock.calls.some(([dest]) => dest === master))
    expect(previewBuses()).toHaveLength(1)
    const firstBus = previewBuses()[0]
    expect(firstBus?.gain.setValueAtTime).toHaveBeenCalledWith(1, 2)
    const firstBusVoiceGains = ctx.gains.filter((g) => g !== master && g !== firstBus)
    expect(firstBusVoiceGains).toHaveLength(41)
    for (const g of firstBusVoiceGains) {
      expect(g.connect).toHaveBeenCalledWith(firstBus)
    }

    const gainsBeforeSecond = ctx.gains.length
    vi.useFakeTimers()
    playSfxPreview()
    expect(firstBus?.gain.cancelScheduledValues).toHaveBeenCalledWith(2)
    expect(firstBus?.gain.setTargetAtTime).toHaveBeenCalledWith(0.0001, 2, 0.008)
    expect(previewBuses()).toHaveLength(2)
    const secondCallGains = ctx.gains.slice(gainsBeforeSecond)
    const secondBus = secondCallGains[0]
    expect(secondBus?.connect).toHaveBeenCalledWith(master)
    expect(secondBus?.gain.setValueAtTime).toHaveBeenCalledWith(1, 2)
    expect(ctx.oscillators).toHaveLength(60)
    const secondBusVoiceGains = secondCallGains.slice(1)
    expect(secondBusVoiceGains).toHaveLength(41)
    for (const g of secondBusVoiceGains) {
      expect(g.connect).toHaveBeenCalledWith(secondBus)
    }
    expect(firstBus?.disconnect).not.toHaveBeenCalled()
    vi.advanceTimersByTime(80)
    expect(firstBus?.disconnect).toHaveBeenCalledTimes(1)
    expect(secondBus?.disconnect).not.toHaveBeenCalled()
  })

  it.each([{ sfxMuted: true }, { sfxVolume: 0 }])('keeps the settings preview silent for %o', async (stored) => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor, stored)
    const { initSettings } = await import('./settings')
    initSettings()
    const { playSfxPreview } = await import('./sound')

    playSfxPreview()
    expect(ctx.oscillators).toHaveLength(0)
    expect(previewBusCount(ctx)).toBe(0)
  })

  it('stopSfxPreview applies the mute gate at once and fades out and disconnects an in-flight preview', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { initSettings, updateSettings } = await import('./settings')
    initSettings()
    const { playSfxPreview, stopSfxPreview } = await import('./sound')

    playSfxPreview()
    const master = ctx.getMasterGain()
    expect(master?.gain.value).toBe(0.8)
    const firstBus = ctx.gains.find((g) => g !== master && g.connect.mock.calls.some(([dest]) => dest === master))
    expect(firstBus).toBeDefined()

    vi.useFakeTimers()
    updateSettings({ sfxMuted: true })
    stopSfxPreview()
    expect(master?.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 2, 0.01)
    expect(firstBus?.gain.cancelScheduledValues).toHaveBeenCalledWith(2)
    expect(firstBus?.gain.setTargetAtTime).toHaveBeenCalledWith(0.0001, 2, 0.004)
    expect(firstBus?.disconnect).not.toHaveBeenCalled()
    vi.advanceTimersByTime(50)
    expect(firstBus?.disconnect).toHaveBeenCalledTimes(1)

    playSfxPreview()
    expect(ctx.oscillators).toHaveLength(30)
  })

  it('stopSfxPreview never creates an AudioContext when no sound has played yet', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { stopSfxPreview } = await import('./sound')

    expect(() => stopSfxPreview()).not.toThrow()
    expect(ctx.Ctor).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('mutes all voices and skips node scheduling when sfxMuted is true', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor, { sfxMuted: true })
    const { initSettings } = await import('./settings')
    initSettings()
    const { playButtonVoice, playClear } = await import('./sound')

    playButtonVoice('paperBtn')
    playClear()
    expect(ctx.oscillators).toHaveLength(0)
    expect(ctx.getMasterGain()?.gain.setTargetAtTime).toHaveBeenCalledWith(0, 2, 0.01)
  })

  it('maps 0% and 200% slider settings to 0 and 1.6 master gain', async () => {
    const silent = stubRunningContext(1)
    stubAudioContext(silent.Ctor, { sfxVolume: 0 })
    const zero = await import('./settings')
    zero.initSettings()
    const { playButtonVoice } = await import('./sound')
    playButtonVoice('paperBtn')
    expect(silent.oscillators).toHaveLength(0)
    expect(silent.getMasterGain()?.gain.value).toBe(0)

    vi.resetModules()
    const boosted = stubRunningContext(1)
    stubAudioContext(boosted.Ctor, { sfxVolume: 200 })
    const full = await import('./settings')
    full.initSettings()
    const boostedSound = await import('./sound')
    boostedSound.playButtonVoice('paperBtn')
    expect(boosted.getMasterGain()?.gain.value).toBe(1.6)
  })
})

describe('BGM engine', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12)

  it('startBgm routes the default Sunny Picnic track through the BGM fusion chain and musicGain into the shared compressor', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { initSettings } = await import('./settings')
    initSettings()
    const { startBgm } = await import('./sound')

    startBgm()
    // shared master compressor + BGM 2.5:1 glue compressor
    expect(ctx.compressors).toHaveLength(2)
    expect(ctx.compressors[1]?.ratio.value).toBe(2.5)
    // BGM 35 Hz high-pass and open 11 kHz ceiling
    const hp = ctx.filters.find((f) => f.type === 'highpass' && f.frequency.value === 35)
    const ceil = ctx.filters.find((f) => f.type === 'lowpass' && f.frequency.value === 11000)
    expect(hp).toBeDefined()
    expect(ceil).toBeDefined()
    // gains: [0] = sfx masterGain (0.8), musicGain feeds the 11000 Hz ceiling at 0.34
    const musicGain = ctx.gains.find((g) => g.connect.mock.calls.some(([dest]) => dest === ceil))
    expect(musicGain?.gain.value).toBe(0.34)
    expect(ctx.oscillators.length).toBeGreaterThan(8)
    expect(ctx.sources.length).toBeGreaterThan(8)
    // first Sunny Picnic flute note enters on 1& (G5 = 79) with a 4 ms laid-back offset
    const firstFlute = ctx.oscillators.find((o) => Math.abs(o.frequency.setValueAtTime.mock.calls[0]?.[0] - midiHz(79)) < 1e-4)
    expect(firstFlute?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(midiHz(79), 4), expect.closeTo(2.04 + 60 / 134 / 2 + 0.004, 5))
  })

  it('stopBgm fades the per-run bus within 25 ms, clears the interval, and never creates a context when idle', async () => {
    const ctx = stubRunningContext(3)
    stubAudioContext(ctx.Ctor)
    const { initSettings } = await import('./settings')
    initSettings()
    const { startBgm, stopBgm } = await import('./sound')

    stopBgm()
    expect(ctx.Ctor).not.toHaveBeenCalled()

    vi.useFakeTimers()
    startBgm()
    expect(ctx.Ctor).toHaveBeenCalledTimes(1)
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    stopBgm()
    expect(clearSpy).toHaveBeenCalled()
    const faded = ctx.gains.filter((g) => g.gain.setTargetAtTime.mock.calls.some(([v, , tc]) => v === 0.0001 && tc === 0.008))
    expect(faded.length).toBe(2)
    for (const g of faded) {
      expect(g.gain.cancelScheduledValues).toHaveBeenCalledWith(3)
      expect(g.gain.setTargetAtTime).toHaveBeenCalledWith(0.0001, 3, 0.008)
    }
  })

  it('playBgmPreview plays only the resolving second half once and stops any in-flight SFX preview', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { initSettings } = await import('./settings')
    initSettings()
    const { playSfxPreview, playBgmPreview } = await import('./sound')

    playSfxPreview()
    const master = ctx.getMasterGain()
    const sfxBus = ctx.gains.find((g) => g !== master && g.connect.mock.calls.some(([dest]) => dest === master))
    expect(sfxBus).toBeDefined()

    playBgmPreview()
    expect(sfxBus?.gain.setTargetAtTime).toHaveBeenCalledWith(0.0001, 2, 0.004)
    // Sunny Picnic bars 7–12 start with B5 (83) on bar 7 beat 1, not bar 1's G5 on 1&
    const firstLead = ctx.oscillators.find((o) => Math.abs(o.frequency.setValueAtTime.mock.calls[0]?.[0] - midiHz(83)) < 1e-4)
    expect(firstLead?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(midiHz(83), 4), expect.closeTo(2.044, 5))
  })

  it('playSfxPreview stops an in-flight BGM run so Settings previews never overlap', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { initSettings } = await import('./settings')
    initSettings()
    const { startBgm, playSfxPreview } = await import('./sound')

    startBgm()
    playSfxPreview()
    const faded = ctx.gains.filter((g) => g.gain.setTargetAtTime.mock.calls.some(([v, , tc]) => v === 0.0001 && tc === 0.008))
    expect(faded.length).toBe(2)
  })

  it.each([{ musicMuted: true }, { musicVolume: 0 }])('keeps BGM silent when music is muted or at 0%% (%o)', async (stored) => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor, stored)
    const { initSettings } = await import('./settings')
    initSettings()
    const { startBgm, playBgmPreview } = await import('./sound')

    startBgm()
    playBgmPreview()
    expect(ctx.oscillators).toHaveLength(0)
    const ceil = ctx.filters.find((f) => f.type === 'lowpass' && f.frequency.value === 11000)
    const musicGain = ctx.gains.find((g) => g.connect.mock.calls.some(([dest]) => dest === ceil))
    expect(musicGain?.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 2, 0.02)
  })

  it('schedules the selected bgmTrack (Music Box Parade celesta hook)', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor, { bgmTrack: 'music-box-parade' })
    const { initSettings } = await import('./settings')
    initSettings()
    const { startBgm } = await import('./sound')

    startBgm()
    const celestaC5 = ctx.oscillators.find((o) => Math.abs(o.frequency.setValueAtTime.mock.calls[0]?.[0] - midiHz(72)) < 1e-4)
    expect(celestaC5).toBeDefined()
    expect(ctx.oscillators.some((o) => Math.abs(o.frequency.setValueAtTime.mock.calls[0]?.[0] - midiHz(79)) < 1e-4)).toBe(false)
  })

  it('syncs masterGain and musicGain immediately when settings change, cancelling prior ramps', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { initSettings, updateSettings } = await import('./settings')
    initSettings()
    const { startBgm } = await import('./sound')

    startBgm()
    const master = ctx.gains[0]
    const ceil = ctx.filters.find((f) => f.type === 'lowpass' && f.frequency.value === 11000)
    const musicGain = ctx.gains.find((g) => g.connect.mock.calls.some(([dest]) => dest === ceil))
    expect(master).toBeDefined()
    expect(musicGain).toBeDefined()

    updateSettings({ sfxVolume: 200, musicVolume: 50 })
    expect(master?.gain.cancelScheduledValues).toHaveBeenLastCalledWith(2)
    expect(master?.gain.setTargetAtTime).toHaveBeenLastCalledWith(1.6, 2, 0.01)
    expect(musicGain?.gain.cancelScheduledValues).toHaveBeenLastCalledWith(2)
    expect(musicGain?.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.17, 2, 0.02)

    updateSettings({ sfxVolume: 100, musicVolume: 100 })
    expect(master?.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.8, 2, 0.01)
    expect(musicGain?.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.34, 2, 0.02)
  })

  it('auto-stops a one-shot playBgmPreview at the end of the second half and disposes the run', async () => {
    const clock = { now: 2 }
    const ctx = stubRunningContext(2)
    const baseCtor = ctx.Ctor.getMockImplementation()
    ctx.Ctor.mockImplementation(function (this: unknown): unknown {
      const c = baseCtor?.call(this) as Record<string, unknown>
      Object.defineProperty(c, 'currentTime', { get: () => clock.now })
      return c
    })
    stubAudioContext(ctx.Ctor)
    const { initSettings } = await import('./settings')
    initSettings()
    const { playBgmPreview } = await import('./sound')

    vi.useFakeTimers()
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    playBgmPreview()
    expect(clearSpy).not.toHaveBeenCalled()

    // Sunny Picnic second half = bars 7–12 = 48 eighth steps at 134 BPM ≈ 10.746 s after start (2.04)
    clock.now = 2.04 + (48 * 60) / 134 / 2 + 0.01
    vi.advanceTimersByTime(100)
    expect(clearSpy).toHaveBeenCalledTimes(1)
    const naturalFade = ctx.gains.filter((g) => g.gain.setTargetAtTime.mock.calls.some(([, , tc]) => tc === 0.12))
    expect(naturalFade.length).toBe(2)
    const runGains = ctx.gains.filter((g) => g.gain.setTargetAtTime.mock.calls.some(([, , tc]) => tc === 0.12 || tc === 0.008))
    vi.advanceTimersByTime(1500)
    for (const g of runGains) expect(g.disconnect).toHaveBeenCalled()
  })

  it('replaces an in-flight BGM preview immediately on a second playBgmPreview call with only one active interval', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { initSettings } = await import('./settings')
    initSettings()
    const { playBgmPreview } = await import('./sound')

    vi.useFakeTimers()
    const setSpy = vi.spyOn(globalThis, 'setInterval')
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    playBgmPreview()
    playBgmPreview()
    expect(setSpy).toHaveBeenCalledTimes(2)
    expect(clearSpy).toHaveBeenCalledTimes(1)
    const quickFades = ctx.gains.filter((g) => g.gain.setTargetAtTime.mock.calls.some(([v, , tc]) => v === 0.0001 && tc === 0.008))
    expect(quickFades.length).toBe(2)
  })
})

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
  setValueAtTime: ReturnType<typeof vi.fn>
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>
  setTargetAtTime: ReturnType<typeof vi.fn>
}

function fakeParam(): FakeParam {
  return {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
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
          ...connectable(),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null as null | (() => void),
        }
        oscillators.push(osc)
        return osc
      },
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

describe('sound', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('stays silent without throwing when AudioContext is unavailable', async () => {
    stubAudioContext(undefined)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playButtonVoice, playClear, playInvalid, playSum10Lock, playToolVoice, playEndStinger, playStuckCue } = await import('./sound')
    expect(() => {
      playButtonVoice('paperBtn')
      playClear(4)
      playInvalid()
      playSum10Lock()
      playToolVoice('undo')
      playEndStinger('perfect', true)
      playStuckCue()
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
      playClear(2)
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

  it('routes voices through per-voice gain into the master bus at 0.5 from the very first sample', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { playButtonVoice } = await import('./sound')

    playButtonVoice('paperBtn')
    const master = ctx.getMasterGain()
    const voiceGain = ctx.gains[1]
    const snap = ctx.sources[0]
    expect(ctx.compressors).toHaveLength(1)
    expect(master?.gain.setValueAtTime).toHaveBeenCalledWith(0.5, 2)
    expect(master?.connect).toHaveBeenCalledWith(ctx.compressors[0])
    expect(master?.gain.setTargetAtTime).toHaveBeenCalledWith(0.5, 2, 0.01)
    expect(snap?.connect).toHaveBeenCalledWith(ctx.filters[0])
    expect(ctx.filters[0]?.connect).toHaveBeenCalledWith(voiceGain)
    expect(voiceGain?.connect).toHaveBeenCalledWith(master)
  })

  it('disconnects oscillator, buffer source, filter, and gain nodes when playback ends', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playSum10Lock } = await import('./sound')

    playSum10Lock()
    const osc = ctx.oscillators[0]
    const src = ctx.sources[0]
    const filter = ctx.filters[0]
    const oscGain = ctx.gains[1]
    const noiseGain = ctx.gains[2]

    osc?.onended?.()
    src?.onended?.()
    expect(osc?.disconnect).toHaveBeenCalledTimes(1)
    expect(oscGain?.disconnect).toHaveBeenCalledTimes(1)
    expect(src?.disconnect).toHaveBeenCalledTimes(1)
    expect(filter?.disconnect).toHaveBeenCalledTimes(1)
    expect(noiseGain?.disconnect).toHaveBeenCalledTimes(1)
  })

  it('schedules the tuned clear pop, whoosh, and 4+ lift', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { playClear } = await import('./sound')

    playClear(4)
    const pop = ctx.oscillators[0]
    expect(pop?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(590, 5), 2)
    expect(pop?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(165, 5), expect.closeTo(2.126, 6))
    expect(pop?.start).toHaveBeenCalledWith(2)
    expect(pop?.stop).toHaveBeenCalledWith(expect.closeTo(2.146, 6))
    // Lift chime scheduled at +30ms for a 4-apple clear
    const lift = ctx.oscillators[1]
    expect(lift?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(590 * 1.5, 5), expect.closeTo(2.03, 6))
    expect(ctx.sources.length).toBeGreaterThan(0)
    expect(ctx.filters[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(480, 5), 2)
  })

  it('omits the lift chime on 2-apple clears', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor)
    const { playClear } = await import('./sound')

    playClear(2)
    expect(ctx.oscillators).toHaveLength(1)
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
  })

  it('schedules the tuned primaryWood body and upward hero disc sub-layer', async () => {
    const ctx = stubRunningContext(1)
    stubAudioContext(ctx.Ctor)
    const { playButtonVoice } = await import('./sound')

    playButtonVoice('primaryWood')
    expect(ctx.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(285, 5), 1)
    expect(ctx.oscillators[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(161.5, 5), expect.closeTo(1.077, 6))

    ctx.oscillators.length = 0
    playButtonVoice('heroDisc')
    expect(ctx.oscillators[1]?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(230, 5), 1)
    expect(ctx.oscillators[1]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(340, 5), expect.closeTo(1 + 0.07 * 0.95 * 0.7, 6))
  })

  it('schedules sum-10 lock, Undo/Hint tails, end stingers, and the mid-game stuck cue', async () => {
    const ctx = stubRunningContext(0)
    stubAudioContext(ctx.Ctor)
    const { playSum10Lock, playToolVoice, playEndStinger, playStuckCue } = await import('./sound')
    const hasFreq = (target: number): boolean =>
      ctx.oscillators.some((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - target) < 1e-4))

    playSum10Lock()
    expect(ctx.oscillators.at(-1)?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(880, 5), 0)

    playToolVoice('undo')
    const rewind = ctx.oscillators.find((o) => o.frequency.setValueAtTime.mock.calls.some(([f]) => typeof f === 'number' && Math.abs(f - 280) < 1e-4))
    expect(rewind).toBeDefined()
    expect(rewind?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(560, 5), expect.closeTo(0.13, 6))

    playToolVoice('hint')
    expect(hasFreq(659.25)).toBe(true)

    ctx.oscillators.length = 0
    playEndStinger('over', false)
    expect(hasFreq(392)).toBe(true)
    expect(hasFreq(523.25)).toBe(true)
    expect(hasFreq(2093)).toBe(false)

    playEndStinger('perfect', true)
    expect(hasFreq(2093)).toBe(true)
    expect(ctx.oscillators.at(-1)?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(2093, 5), expect.closeTo(0.585, 6))
    expect(ctx.oscillators.at(-1)?.start).toHaveBeenCalledWith(expect.closeTo(0.585, 6))

    playEndStinger('stuck', false)
    expect(hasFreq(329.63)).toBe(true)

    playStuckCue()
    expect(ctx.oscillators.at(-1)?.frequency.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(311.13, 5), expect.closeTo(0.12, 6))
  })

  it('mutes all voices and skips node scheduling when sfxMuted is true', async () => {
    const ctx = stubRunningContext(2)
    stubAudioContext(ctx.Ctor, { sfxMuted: true })
    const { initSettings } = await import('./settings')
    initSettings()
    const { playButtonVoice, playClear } = await import('./sound')

    playButtonVoice('paperBtn')
    playClear(4)
    expect(ctx.oscillators).toHaveLength(0)
    expect(ctx.getMasterGain()?.gain.setTargetAtTime).toHaveBeenCalledWith(0, 2, 0.01)
  })

  it('maps 0% and 200% slider settings to 0 and 1 master gain', async () => {
    const silent = stubRunningContext(1)
    stubAudioContext(silent.Ctor, { sfxVolume: 0 })
    const zero = await import('./settings')
    zero.initSettings()
    const { playButtonVoice } = await import('./sound')
    playButtonVoice('paperBtn')
    expect(silent.oscillators).toHaveLength(0)
    expect(silent.getMasterGain()?.gain.setTargetAtTime).toHaveBeenCalledWith(0, 1, 0.01)

    vi.resetModules()
    const boosted = stubRunningContext(1)
    stubAudioContext(boosted.Ctor, { sfxVolume: 200 })
    const full = await import('./settings')
    full.initSettings()
    const boostedSound = await import('./sound')
    boostedSound.playButtonVoice('paperBtn')
    expect(boosted.getMasterGain()?.gain.setTargetAtTime).toHaveBeenCalledWith(1, 1, 0.01)
  })
})

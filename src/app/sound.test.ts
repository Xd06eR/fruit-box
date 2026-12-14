import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function stubAudioContext(ctor: unknown): void {
  vi.stubGlobal('window', { AudioContext: ctor })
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
    const { playClick, playClear, playInvalid } = await import('./sound')
    expect(() => {
      playClick()
      playClear(4)
      playInvalid()
    }).not.toThrow()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('logs once, latches disabled, and never throws when AudioContext construction fails', async () => {
    const ctor = vi.fn(() => {
      throw new DOMException('No audio output device', 'NotSupportedError')
    })
    stubAudioContext(ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playClick, playClear } = await import('./sound')

    expect(() => {
      playClick()
      playClear(2)
    }).not.toThrow()
    expect(ctor).toHaveBeenCalledTimes(1)
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('audio init failed')
  })

  it('latches disabled without throwing when node scheduling fails', async () => {
    const start = vi.fn()
    const Ctor = vi.fn(function (this: unknown) {
      return {
        state: 'running',
        currentTime: 0,
        destination: {},
        createOscillator: () => ({
          type: 'sine',
          frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          connect: () => ({ connect: () => ({}) }),
          start,
          stop: () => {},
        }),
        createGain: () => ({
          gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          connect: () => ({}),
        }),
      }
    })
    // fail on the second voice's start() call
    start.mockImplementationOnce(() => {}).mockImplementationOnce(() => {
      throw new DOMException('Context closed', 'InvalidStateError')
    })
    stubAudioContext(Ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playClick, playInvalid } = await import('./sound')

    expect(() => {
      playClick()
      playInvalid()
      playClick()
    }).not.toThrow()
    expect(start).toHaveBeenCalledTimes(2)
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('audio playback failed')
  })

  it('logs a rejected resume without an unhandled rejection or throwing into callers', async () => {
    const Ctor = vi.fn(function (this: unknown) {
      return {
        state: 'suspended',
        resume: () => Promise.reject(new DOMException('Not allowed', 'NotAllowedError')),
        currentTime: 0,
        destination: {},
        createOscillator: () => ({
          type: 'sine',
          frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          connect: () => ({ connect: () => ({}) }),
          start: () => {},
          stop: () => {},
        }),
        createGain: () => ({
          gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          connect: () => ({}),
        }),
      }
    })
    stubAudioContext(Ctor)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { playClick } = await import('./sound')

    expect(() => playClick()).not.toThrow()
    await new Promise((r) => setTimeout(r, 0))
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('audio resume failed')
  })

  it('schedules the clear pitch ramp on a running context', async () => {
    const setValueAtTime = vi.fn()
    const exponentialRampToValueAtTime = vi.fn()
    const start = vi.fn()
    const stop = vi.fn()
    const Ctor = vi.fn(function (this: unknown) {
      return {
        state: 'running',
        currentTime: 2,
        destination: {},
        createOscillator: () => ({
          type: 'sine',
          frequency: { setValueAtTime, exponentialRampToValueAtTime },
          connect: () => ({ connect: () => ({}) }),
          start,
          stop,
        }),
        createGain: () => ({
          gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          connect: () => ({}),
        }),
      }
    })
    stubAudioContext(Ctor)
    const { playClear } = await import('./sound')

    playClear(4)
    expect(setValueAtTime).toHaveBeenCalledWith(680, 2)
    expect(exponentialRampToValueAtTime).toHaveBeenCalledWith(180, 2.09)
    expect(start).toHaveBeenCalledWith(2)
    expect(stop).toHaveBeenCalledWith(2.09)
  })
})

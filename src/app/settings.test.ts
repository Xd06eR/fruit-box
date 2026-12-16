import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// settings.ts reads window.matchMedia at module scope, so each test stubs the
// DOM globals first and then imports a fresh copy of the module.
function stubDom(storage: Map<string, string>): void {
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
  })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
  })
  vi.stubGlobal('document', {
    documentElement: { dataset: {}, style: { setProperty: () => {} } },
    body: { style: { setProperty: () => {} } },
  })
}

describe('settings helpSeen', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults helpSeen to false when storage is empty', async () => {
    stubDom(new Map())
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().helpSeen).toBe(false)
  })

  it('round-trips helpSeen true through storage', async () => {
    const storage = new Map<string, string>()
    stubDom(storage)
    const first = await import('./settings')
    first.initSettings()
    first.updateSettings({ helpSeen: true })
    vi.resetModules()
    const second = await import('./settings')
    second.initSettings()
    expect(second.getSettings().helpSeen).toBe(true)
  })

  it('falls back to false when the stored helpSeen is not a boolean', async () => {
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ helpSeen: 'yes' })]]))
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().helpSeen).toBe(false)
  })

  it('defaults helpSeen to false on a stored object that predates the field', async () => {
    stubDom(
      new Map([['fruit-box.settings.v1', JSON.stringify({ motion: 'on', colors: 'light', zoom: 125 })]]),
    )
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().helpSeen).toBe(false)
    expect(settings.getSettings().motion).toBe('on')
    expect(settings.getSettings().colors).toBe('light')
    expect(settings.getSettings().zoom).toBe(125)
  })
})

describe('settings zoom', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps a stored zoom that is one of the fixed levels', async () => {
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ zoom: 150 })]]))
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().zoom).toBe(150)
  })

  it('falls back to 100 when the stored zoom is off the fixed levels', async () => {
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ zoom: 120 })]]))
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().zoom).toBe(100)
  })

  it('falls back to 100 when the stored zoom is not a number', async () => {
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ zoom: '150' })]]))
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().zoom).toBe(100)
  })
})

describe('settings sound effects', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults sfxVolume to 100 and sfxMuted to false when storage is empty or predates them', async () => {
    stubDom(new Map())
    const empty = await import('./settings')
    empty.initSettings()
    expect(empty.getSettings().sfxVolume).toBe(100)
    expect(empty.getSettings().sfxMuted).toBe(false)

    vi.resetModules()
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ motion: 'on', zoom: 125 })]]))
    const legacy = await import('./settings')
    legacy.initSettings()
    expect(legacy.getSettings().sfxVolume).toBe(100)
    expect(legacy.getSettings().sfxMuted).toBe(false)
  })

  it('keeps a stored 80 volume as a user choice rather than resetting it to 100', async () => {
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ sfxVolume: 80 })]]))
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().sfxVolume).toBe(80)
  })

  it('round-trips sfxVolume and sfxMuted through storage, including 0 and 200', async () => {
    const storage = new Map<string, string>()
    stubDom(storage)
    const first = await import('./settings')
    first.initSettings()
    first.updateSettings({ sfxVolume: 200, sfxMuted: true })
    vi.resetModules()
    const second = await import('./settings')
    second.initSettings()
    expect(second.getSettings().sfxVolume).toBe(200)
    expect(second.getSettings().sfxMuted).toBe(true)

    second.updateSettings({ sfxVolume: 0, sfxMuted: false })
    vi.resetModules()
    const third = await import('./settings')
    third.initSettings()
    expect(third.getSettings().sfxVolume).toBe(0)
    expect(third.getSettings().sfxMuted).toBe(false)
  })

  it('falls back to 100 for off-grid, out-of-range, fractional, or non-numeric stored sfxVolume', async () => {
    for (const bad of [-5, 205, 83, 199, 50.5, '80', null, true]) {
      vi.resetModules()
      stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ sfxVolume: bad })]]))
      const settings = await import('./settings')
      settings.initSettings()
      expect(settings.getSettings().sfxVolume).toBe(100)
    }
  })

  it('falls back to false when stored sfxMuted is not a boolean', async () => {
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ sfxMuted: 'yes' })]]))
    const settings = await import('./settings')
    settings.initSettings()
    expect(settings.getSettings().sfxMuted).toBe(false)
  })
})

describe('settings music', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults musicVolume to 100, musicMuted to false, and bgmTrack to picnic-dash on empty or legacy storage', async () => {
    stubDom(new Map())
    const empty = await import('./settings')
    empty.initSettings()
    expect(empty.getSettings().musicVolume).toBe(100)
    expect(empty.getSettings().musicMuted).toBe(false)
    expect(empty.getSettings().bgmTrack).toBe('picnic-dash')

    vi.resetModules()
    stubDom(new Map([['fruit-box.settings.v1', JSON.stringify({ sfxVolume: 80, sfxMuted: true })]]))
    const legacy = await import('./settings')
    legacy.initSettings()
    expect(legacy.getSettings().musicVolume).toBe(100)
    expect(legacy.getSettings().musicMuted).toBe(false)
    expect(legacy.getSettings().bgmTrack).toBe('picnic-dash')
    expect(legacy.getSettings().sfxVolume).toBe(80)
  })

  it('round-trips musicVolume, musicMuted, and bgmTrack through storage', async () => {
    const storage = new Map<string, string>()
    stubDom(storage)
    const first = await import('./settings')
    first.initSettings()
    first.updateSettings({ musicVolume: 150, musicMuted: true, bgmTrack: 'orchard-hop' })
    vi.resetModules()
    const second = await import('./settings')
    second.initSettings()
    expect(second.getSettings().musicVolume).toBe(150)
    expect(second.getSettings().musicMuted).toBe(true)
    expect(second.getSettings().bgmTrack).toBe('orchard-hop')

    second.updateSettings({ musicVolume: 0, musicMuted: false, bgmTrack: 'music-box-parade' })
    vi.resetModules()
    const third = await import('./settings')
    third.initSettings()
    expect(third.getSettings().musicVolume).toBe(0)
    expect(third.getSettings().musicMuted).toBe(false)
    expect(third.getSettings().bgmTrack).toBe('music-box-parade')
  })

  it('falls back to music defaults for invalid stored music fields without touching valid ones', async () => {
    for (const badVolume of [-5, 205, 83, 50.5, '80', null]) {
      vi.resetModules()
      stubDom(
        new Map([
          [
            'fruit-box.settings.v1',
            JSON.stringify({ musicVolume: badVolume, musicMuted: 'yes', bgmTrack: 'unknown-track', sfxVolume: 65 }),
          ],
        ]),
      )
      const settings = await import('./settings')
      settings.initSettings()
      expect(settings.getSettings().musicVolume).toBe(100)
      expect(settings.getSettings().musicMuted).toBe(false)
      expect(settings.getSettings().bgmTrack).toBe('picnic-dash')
      expect(settings.getSettings().sfxVolume).toBe(65)
    }
  })
})

describe('settings storage failures', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('falls back to defaults when storage reads throw or hold malformed JSON', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener: () => {} }) })
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('Access denied', 'SecurityError')
      },
      setItem: () => {},
    })
    const root = { dataset: {} as Record<string, string>, style: { setProperty: () => {} } }
    vi.stubGlobal('document', { documentElement: root, body: { style: { setProperty: () => {} } } })
    const blocked = await import('./settings')
    blocked.initSettings()
    expect(blocked.getSettings()).toEqual({
      motion: 'auto',
      colors: 'normal',
      zoom: 100,
      helpSeen: false,
      sfxVolume: 100,
      sfxMuted: false,
      musicVolume: 100,
      musicMuted: false,
      bgmTrack: 'picnic-dash',
    })
    expect(root.dataset.motion).toBe('full')
    expect(errorSpy).toHaveBeenCalledTimes(1)

    vi.resetModules()
    stubDom(new Map([['fruit-box.settings.v1', '{broken']]))
    const corrupt = await import('./settings')
    corrupt.initSettings()
    expect(corrupt.getSettings().zoom).toBe(100)
  })

  it('applies settings in memory when persistence is full or blocked, and rethrows unexpected errors', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const root = { dataset: {} as Record<string, string>, style: { setProperty: () => {} } }
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener: () => {} }) })
    vi.stubGlobal('document', { documentElement: root, body: { style: { setProperty: () => {} } } })
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      },
    })
    const settings = await import('./settings')
    settings.initSettings()
    expect(() => settings.updateSettings({ motion: 'on', colors: 'high', zoom: 150 })).not.toThrow()
    expect(settings.getSettings()).toMatchObject({ motion: 'on', colors: 'high', zoom: 150 })
    expect(root.dataset.motion).toBe('reduce')
    expect(root.dataset.colors).toBe('high')
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('failed to save settings')

    vi.resetModules()
    errorSpy.mockClear()
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
    const blockedWrite = await import('./settings')
    blockedWrite.initSettings()
    expect(() => blockedWrite.updateSettings({ zoom: 175 })).not.toThrow()
    expect(blockedWrite.getSettings().zoom).toBe(175)
    expect(errorSpy).toHaveBeenCalledTimes(1)

    vi.resetModules()
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new TypeError('unexpected')
      },
    })
    const buggy = await import('./settings')
    buggy.initSettings()
    expect(() => buggy.updateSettings({ zoom: 125 })).toThrow(TypeError)
    expect(buggy.getSettings().zoom).toBe(100)
  })
})

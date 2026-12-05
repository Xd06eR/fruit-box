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

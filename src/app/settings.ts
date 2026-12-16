// User display settings (Settings screen). Persisted to localStorage and
// resolved onto <html> data attributes that styles.css keys off:
//   data-motion="reduce|full"  data-colors="light|high" (absent = normal)
// Zoom is applied as CSS `zoom` on <body>: px, rem, and cqw scale with it,
// while vw/dvh stay anchored to the un-zoomed viewport, so layout keys on
// cqw and local px, never vw. The game screen freezes its local geometry to
// the zoom-100 size (the magnify model): zooming enlarges it 1:1 until it
// outgrows the viewport, then the page scrolls vertically — horizontal
// overflow is never allowed. The raw dvh terms are #app's min-height (which
// divides out the zoom to stay exactly viewport-height when content fits) plus
// the un-zoomed height-fit width terms on the game board and the result card.
// Board orientation keys on the zoom-invariant viewport aspect (data-board).
// Also persists the first-run helpSeen flag: storage only, never an attribute.

import { DEFAULT_BGM_TRACK, isBgmTrackId } from './bgmTracks'
import type { BgmTrackId } from './bgmTracks'

export interface Settings {
  motion: 'auto' | 'on' | 'off'
  colors: 'normal' | 'light' | 'high'
  zoom: number
  helpSeen: boolean
  sfxVolume: number
  sfxMuted: boolean
  musicVolume: number
  musicMuted: boolean
  bgmTrack: BgmTrackId
}

export const ZOOM_LEVELS: readonly number[] = [50, 75, 100, 125, 150, 175, 200]

const STORAGE_KEY = 'fruit-box.settings.v1'
const DEFAULTS: Settings = {
  motion: 'auto',
  colors: 'normal',
  zoom: 100,
  helpSeen: false,
  sfxVolume: 100,
  sfxMuted: false,
  musicVolume: 100,
  musicMuted: false,
  bgmTrack: DEFAULT_BGM_TRACK,
}

const osMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

let current: Settings = DEFAULTS

// off-level values fall to the default, never snap: snapping would be
// migration code by another name
function parseZoom(value: unknown): number {
  return typeof value === 'number' && ZOOM_LEVELS.includes(value) ? value : DEFAULTS.zoom
}

// off-grid, off-range, or fractional values fall to the default, never clamp or snap
function parseVolume(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 200 && value % 5 === 0
    ? value
    : fallback
}

// tolerant parse: recognized fields apply, anything the current shape does
// not recognize falls to defaults — settings never carry migration code
function parseSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return DEFAULTS
  const s = raw as Record<string, unknown>
  return {
    motion: s.motion === 'on' || s.motion === 'off' ? s.motion : 'auto',
    colors: s.colors === 'light' || s.colors === 'high' ? s.colors : 'normal',
    zoom: parseZoom(s.zoom),
    helpSeen: s.helpSeen === true,
    sfxVolume: parseVolume(s.sfxVolume, DEFAULTS.sfxVolume),
    sfxMuted: s.sfxMuted === true,
    musicVolume: parseVolume(s.musicVolume, DEFAULTS.musicVolume),
    musicMuted: s.musicMuted === true,
    bgmTrack: isBgmTrackId(s.bgmTrack) ? s.bgmTrack : DEFAULTS.bgmTrack,
  }
}

function apply(): void {
  const root = document.documentElement
  const reduced = current.motion === 'on' || (current.motion === 'auto' && osMotion.matches)
  root.dataset.motion = reduced ? 'reduce' : 'full'
  if (current.colors === 'normal') delete root.dataset.colors
  else root.dataset.colors = current.colors
  document.body.style.setProperty('zoom', current.zoom === 100 ? '' : String(current.zoom / 100))
  root.style.setProperty('--zoom', String(current.zoom / 100))
}

// Blocked storage (SecurityError), full quota (QuotaExceededError), and
// malformed JSON (SyntaxError) fall back to session-only settings; unexpected
// errors still throw.
function isExpectedStorageError(error: unknown): boolean {
  return (
    error instanceof SyntaxError ||
    (error instanceof DOMException &&
      (error.name === 'SecurityError' || error.name === 'QuotaExceededError'))
  )
}

export function initSettings(): void {
  try {
    current = parseSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch (error) {
    if (!isExpectedStorageError(error)) throw error
    console.error('failed to load settings', error)
    current = DEFAULTS
  }
  apply()
  // an OS-level motion change re-resolves only while the setting is 'auto'
  osMotion.addEventListener('change', () => {
    if (current.motion === 'auto') apply()
  })
}

export function getSettings(): Settings {
  return current
}

export function updateSettings(patch: Partial<Settings>): void {
  const next = parseSettings({ ...current, ...patch })
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (error) {
    if (!isExpectedStorageError(error)) throw error
    console.error('failed to save settings', error)
  }
  current = next
  apply()
  for (const listener of listeners) listener(current)
}

type SettingsListener = (settings: Settings) => void
const listeners = new Set<SettingsListener>()

export function onSettingsChange(listener: SettingsListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function motionReduced(): boolean {
  return document.documentElement.dataset.motion === 'reduce'
}

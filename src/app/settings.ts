// User display settings (Settings screen). Persisted to localStorage and
// resolved onto <html> data attributes that styles.css keys off:
//   data-motion="reduce|full"  data-colors="light|high" (absent = normal)
// Zoom is applied as CSS `zoom` on <body> so every unit (px, rem, cqw, vw)
// scales uniformly — root font-size scaling would miss the board's cqw/vw sizes.
// Also persists the first-run helpSeen flag: storage only, never an attribute.

export interface Settings {
  motion: 'auto' | 'on' | 'off'
  colors: 'normal' | 'light' | 'high'
  zoom: number
  helpSeen: boolean
}

export const ZOOM_MIN = 50
export const ZOOM_MAX = 200
export const ZOOM_STEP = 10

const STORAGE_KEY = 'fruit-box.settings.v1'
const DEFAULTS: Settings = { motion: 'auto', colors: 'normal', zoom: 100, helpSeen: false }

const osMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

let current: Settings = DEFAULTS

function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return DEFAULTS.zoom
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value / ZOOM_STEP) * ZOOM_STEP))
}

// tolerant parse: recognized fields apply, anything the current shape does
// not recognize falls to defaults — settings never carry migration code
function parseSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return DEFAULTS
  const s = raw as Record<string, unknown>
  return {
    motion: s.motion === 'on' || s.motion === 'off' ? s.motion : 'auto',
    colors: s.colors === 'light' || s.colors === 'high' ? s.colors : 'normal',
    zoom: clampZoom(typeof s.zoom === 'number' ? s.zoom : DEFAULTS.zoom),
    helpSeen: s.helpSeen === true,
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

export function initSettings(): void {
  try {
    current = parseSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch (error) {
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
  current = parseSettings({ ...current, ...patch })
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  } catch (error) {
    console.error('failed to save settings', error)
  }
  apply()
}

export function motionReduced(): boolean {
  return document.documentElement.dataset.motion === 'reduce'
}

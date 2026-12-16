import './styles.css'

import {
  applySelection,
  canHint,
  canUndo,
  createGame,
  endGame,
  findValidBoxes,
  hintOnBoard,
  normalizeSeedCode,
  tick,
  undoMove,
  useHint,
  BOARD_COLS,
  BOARD_ROWS,
} from '@/features/game'
import type { Board, GameState, Mode, Rect } from '@/features/game'
import {
  boardFromPayload,
  decodeShareCode,
  formatTimeTenths,
  loadRecords,
  payloadFromGame,
  perfectTimeTenths,
  saveRecords,
  updateBest,
} from '@/features/records'
import type { SharePayload } from '@/features/records'

import { initBoardOrientation } from './boardOrientation'
import { BoardView } from './boardView'
import { HELP_SCENES } from './helpScenes'
import type { HelpSceneSpec } from './helpScenes'
import { createHudSync } from './hudSync'
import { buildEndSummary } from './endSummary'
import { createOverlayMotion } from './overlayMotion'
import {
  playBgmPreview,
  playButtonVoice,
  playClear,
  playEndStinger,
  playInvalid,
  playStuckCue,
  playSfxPreview,
  playToolVoice,
  startBgm,
  stopBgm,
  stopSfxPreview,
} from './sound'
import type { EndingKind } from './sound'
import { BGM_TRACKS } from './bgmTracks'
import { matchResultPath, shareResultLink } from './shareLink'
import { getSettings, initSettings, motionReduced, updateSettings, ZOOM_LEVELS } from './settings'
import type { Settings } from './settings'
import { sampleDirections, sampleThrow } from './throw'

const TOTAL_CELLS = BOARD_ROWS * BOARD_COLS
const SVG_NS = 'http://www.w3.org/2000/svg'

const appRoot = document.getElementById('app')
if (!appRoot) throw new Error('missing #app root')
const app = appRoot

let records = loadRecords()
let game: GameState | null = null
let view: BoardView | null = null
let hudSync: ReturnType<typeof createHudSync> | null = null
// the seed latch: a committed code deals that board from every mode entry
// until cleared; session memory only, a reload resets it
let latchedSeed: string | null = null
// last non-zero SFX slider level, so unmuting from 0% restores what the player had
let lastAudibleSfxVolume = 100
// last non-zero Music slider level, restored on unmute from 0%
let lastAudibleMusicVolume = 100
// a board-override game's opening board, copied at start for the overlay's
// replay — createGame stores a passed board by reference, so replay keeps
// its own copy
let replayBoard: Board | null = null
let rafId = 0
let lastTimestamp = 0
let currentDigits = ''
const overlayMotion = createOverlayMotion({ reduced: motionReduced })

function el(tag: string, className?: string, text?: string): HTMLElement {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function btn(className?: string, text?: string): HTMLButtonElement {
  return el('button', className, text) as HTMLButtonElement
}

// Pointer presses sound on pointerdown (synced with the 3px :active press);
// keyboard or assistive clicks (detail === 0) sound on click. Release never
// double-plays, and the action itself still commits on click so drag-off cancels.
function wireButtonSound(button: HTMLButtonElement, play: () => void): void {
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || button.disabled) return
    play()
  })
  button.addEventListener('click', (event) => {
    if (event.detail === 0 && !button.disabled) play()
  })
}

// The Settings motion preview: a full mini clear on the two showcase apples —
// a simulated pointer drags the band diagonally over the pair, its fill flips
// at sum 10, then the outcome plays (Full = the real throw model, Reduced =
// instant vanish; the drag gives the vanish its cause). The reappearance
// afterwards is stage management. A run token makes re-clicks restart cleanly:
// stale timers no-op.
let showcaseRun = 0

// the throw preview's pace, tuned by feel in the live app: 0.625× the 512
// reference scale, applied as the sampleThrow scaleWidth so the flight reads
// at near-real-game pace on the small stage
const SHOWCASE_SPEED = 0.625

// the drag narration's pace, tuned by feel in the live app: a 200ms sweep with
// a 240ms sum-10 hold
const SHOWCASE_SWEEP_MS = 200
const SHOWCASE_HOLD_MS = 240

function makeAppleCell(digit: string, extraClass: string): HTMLElement {
  const cell = el('div', `cell ${extraClass}`)
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS(SVG_NS, 'use')
  use.setAttribute('href', '#apple')
  svg.appendChild(use)
  cell.append(svg, el('span', 'num', digit))
  return cell
}

// a Windows-style arrow cursor; the tip sits at the viewBox's top-left
function makePointerCursor(): SVGElement {
  const pointer = document.createElementNS(SVG_NS, 'svg')
  pointer.setAttribute('class', 'showcase-pointer')
  pointer.setAttribute('viewBox', '0 0 24 24')
  pointer.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', 'M2 1 L2 18 L6.6 14 L9.6 21.5 L12.3 20.3 L9.3 13 L15.5 13 Z')
  path.setAttribute('fill', '#fff')
  path.setAttribute('stroke', '#1a1a1a')
  path.setAttribute('stroke-width', '1.2')
  path.setAttribute('stroke-linejoin', 'round')
  pointer.appendChild(path)
  pointer.setAttribute('hidden', '')
  return pointer
}

function playShowcase(stage: HTMLElement, cells: HTMLElement[], band: HTMLElement, pointer: SVGElement): void {
  const run = ++showcaseRun
  const live = () => run === showcaseRun
  for (const cell of cells) {
    cell.getAnimations().forEach((a) => a.cancel())
    cell.style.visibility = ''
    cell.classList.remove('selected')
  }
  band.getAnimations().forEach((a) => a.cancel())
  band.hidden = true
  band.classList.remove('sum10')
  pointer.getAnimations().forEach((a) => a.cancel())
  pointer.setAttribute('hidden', '')

  // geometry in local px via offset*: getBoundingClientRect returns post-zoom
  // px under the app's zoom setting, while style and WAAPI px are local
  const row = band.parentElement as HTMLElement
  const pad = 4
  const x1 = Math.min(...cells.map((c) => c.offsetLeft)) - pad
  const y1 = Math.min(...cells.map((c) => c.offsetTop)) - pad
  const x2 = Math.max(...cells.map((c) => c.offsetLeft + c.offsetWidth)) + pad
  const y2 = Math.max(...cells.map((c) => c.offsetTop + c.offsetHeight)) + pad
  const sweepMs = SHOWCASE_SWEEP_MS

  // the human move: the band grows diagonally from the top-left corner while
  // the pointer cursor travels with the moving corner
  band.style.left = `${x1}px`
  band.style.top = `${y1}px`
  band.style.width = '0px'
  band.style.height = '0px'
  band.hidden = false
  band.animate([{ width: '0px', height: '0px' }, { width: `${x2 - x1}px`, height: `${y2 - y1}px` }], {
    duration: sweepMs,
    easing: 'ease-out',
    fill: 'forwards',
  })
  pointer.style.left = `${x1 - 2}px`
  pointer.style.top = `${y1 - 1}px`
  pointer.removeAttribute('hidden')
  pointer.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(${x2 - x1}px, ${y2 - y1}px)` }], {
    duration: sweepMs,
    easing: 'ease-out',
    fill: 'forwards',
  })
  window.setTimeout(() => {
    if (!live()) return
    band.classList.add('sum10')
    for (const cell of cells) cell.classList.add('selected')
  }, sweepMs + 10)
  window.setTimeout(() => {
    if (!live()) return
    band.getAnimations().forEach((a) => a.cancel())
    band.hidden = true
    band.classList.remove('sum10')
    pointer.setAttribute('hidden', '')
    for (const cell of cells) cell.classList.remove('selected')
    if (motionReduced()) {
      for (const cell of cells) cell.style.visibility = 'hidden'
      window.setTimeout(() => {
        if (!live()) return
        for (const cell of cells) cell.style.visibility = ''
      }, 500)
      return
    }
    let maxDuration = 0
    const dirs = sampleDirections(cells.length)
    for (const [k, cell] of cells.entries()) {
      const x0 = row.offsetLeft + cell.offsetLeft + cell.offsetWidth / 2
      const y0 = row.offsetTop + cell.offsetTop + cell.offsetHeight / 2
      const rr = Math.max(cell.offsetWidth, cell.offsetHeight) * 0.75
      // sampled at SHOWCASE_SPEED × the 512 reference: the preview reads at
      // near-real-game speeds, not a miniaturized slow motion (bounds stay
      // the real stage)
      const { frames, duration } = sampleThrow(
        x0,
        y0,
        stage.offsetWidth,
        stage.offsetHeight,
        rr,
        dirs[k],
        512 * SHOWCASE_SPEED,
      )
      cell.animate(frames, { duration, fill: 'forwards' })
      maxDuration = Math.max(maxDuration, duration)
    }
    window.setTimeout(() => {
      if (!live()) return
      for (const cell of cells) cell.getAnimations().forEach((a) => a.cancel())
    }, maxDuration + 30)
  }, sweepMs + SHOWCASE_HOLD_MS)
}

// A help figure: a mid-game scrap staged with the real board components, so the
// picture is the game's look by construction and the Display settings re-skin
// it live. Each scene freezes at its teaching beat — the apples never clear.
function buildHelpScene(spec: HelpSceneSpec): { root: HTMLElement; play: () => void } {
  const root = el('div', 'help-scene')
  // a visual aid only: the section text carries the same information
  root.setAttribute('aria-hidden', 'true')
  const cellAt: HTMLElement[][] = []
  const enclosed: HTMLElement[] = []
  spec.grid.forEach((rowText, r) => {
    const row = rowText.split(' ').map((token, c) => {
      const cell = token === '.' ? el('div', 'cell help-cell') : makeAppleCell(token, 'help-cell')
      const inTarget =
        r >= spec.target.r1 && r <= spec.target.r2 && c >= spec.target.c1 && c <= spec.target.c2
      if (inTarget && token !== '.') enclosed.push(cell)
      root.append(cell)
      return cell
    })
    cellAt.push(row)
  })
  const band = el('div', 'selection')
  band.hidden = true
  const pointer = makePointerCursor()
  root.append(band, pointer)

  let run = 0
  const play = (): void => {
    run += 1
    const myRun = run
    // geometry in local px via offset*: getBoundingClientRect returns post-zoom
    // px under the app's zoom setting, while style and WAAPI px are local
    const from = cellAt[spec.target.r1][spec.target.c1]
    const to = cellAt[spec.target.r2][spec.target.c2]
    const pad = 4
    const x1 = from.offsetLeft - pad
    const y1 = from.offsetTop - pad
    const x2 = to.offsetLeft + to.offsetWidth + pad
    const y2 = to.offsetTop + to.offsetHeight + pad
    for (const a of band.getAnimations()) a.cancel()
    for (const a of pointer.getAnimations()) a.cancel()
    band.classList.remove('sum10')
    for (const cell of enclosed) cell.classList.remove('selected')
    // the frozen frame sits in percent of the scene so it tracks the fluid
    // cells through resizes — the same pattern as the game's hint/reveal marks
    const freeze = (): void => {
      const w = root.offsetWidth
      const h = root.offsetHeight
      band.getAnimations().forEach((a) => a.cancel())
      pointer.getAnimations().forEach((a) => a.cancel())
      band.style.left = `${((x1 / w) * 100).toFixed(2)}%`
      band.style.top = `${((y1 / h) * 100).toFixed(2)}%`
      band.style.width = `${(((x2 - x1) / w) * 100).toFixed(2)}%`
      band.style.height = `${(((y2 - y1) / h) * 100).toFixed(2)}%`
      band.hidden = false
      if (spec.sum10) band.classList.add('sum10')
      for (const cell of enclosed) cell.classList.add('selected')
      pointer.style.left = `${(((x2 - 2) / w) * 100).toFixed(2)}%`
      pointer.style.top = `${(((y2 - 1) / h) * 100).toFixed(2)}%`
      pointer.removeAttribute('hidden')
    }
    if (motionReduced()) {
      freeze()
      return
    }
    // the showcase's human move: the band grows diagonally from the top-left
    // corner while the pointer travels with the moving corner, then the scene
    // freezes at the beat
    band.style.left = `${x1}px`
    band.style.top = `${y1}px`
    band.style.width = '0px'
    band.style.height = '0px'
    band.hidden = false
    band.animate([{ width: '0px', height: '0px' }, { width: `${x2 - x1}px`, height: `${y2 - y1}px` }], {
      duration: SHOWCASE_SWEEP_MS,
      easing: 'ease-out',
      fill: 'forwards',
    })
    pointer.style.left = `${x1 - 2}px`
    pointer.style.top = `${y1 - 1}px`
    pointer.removeAttribute('hidden')
    pointer.animate(
      [{ transform: 'translate(0px, 0px)' }, { transform: `translate(${x2 - x1}px, ${y2 - y1}px)` }],
      { duration: SHOWCASE_SWEEP_MS, easing: 'ease-out', fill: 'forwards' },
    )
    window.setTimeout(() => {
      if (myRun !== run) return
      freeze()
    }, SHOWCASE_SWEEP_MS + 10)
  }
  return { root, play }
}

// one toast lives at a time; a new share replaces the previous toast instantly
let liveToast: HTMLElement | null = null

function toast(message: string, failed = false): void {
  liveToast?.remove()
  const note = el('div', 'toast' + (failed ? ' toast-fail' : ''), message)
  document.body.appendChild(note)
  liveToast = note
  // the inner timer must match the CSS exit duration: the element leaves only after the exit ends
  window.setTimeout(() => {
    note.classList.add('toast-out')
    window.setTimeout(() => {
      note.remove()
      if (liveToast === note) liveToast = null
    }, 160)
  }, 3000)
}

function shareResult(payload: SharePayload): void {
  // Share's click blip confirms the clipboard outcome (ADR-0059), so it plays
  // on resolve rather than pointerdown; failure plays only the invalid voice
  shareResultLink(payload).then(
    () => {
      playButtonVoice('iconBtn')
      toast('Link copied to clipboard')
    },
    (error: unknown) => {
      console.error('share failed', error)
      playInvalid()
      toast('Share failed', true)
    },
  )
}

function renderMenu(): void {
  stopTimer()
  stopBgm()
  game = null
  view?.destroy()
  view = null
  hudSync = null
  app.replaceChildren()

  const menu = el('div', 'menu')

  const banner = el('div', 'menu-banner')
  banner.append(el('h1', 'title', 'Fruit Box'))
  banner.append(
    el('p', 'tagline', 'Drag a box around apples that add up to 10. Clear them all!'),
  )
  menu.append(banner)

  const modes: { mode: Mode; label: string; slots: [string, string, string] }[] = [
    { mode: 'classic', label: 'Classic', slots: ['120s', '3 undo', '3 hints'] },
    { mode: 'blitz', label: 'Blitz', slots: ['60s (+1s/clear)', '3 undo', '3 hints'] },
    { mode: 'zen', label: 'Zen', slots: ['Untimed', '∞ undo', '∞ hints'] },
  ]

  const seeded = () => (latchedSeed ? { seed: latchedSeed } : {})

  // the disc is the real button; the card click is the wide target, so the
  // disc stops propagation to avoid a double startGame
  const hero = el('div', 'menu-hero')
  hero.append(appleArtwork())
  const heroName = el('p', 'mode-name', 'Classic')
  if (latchedSeed) heroName.append(el('span', 'seed-chip', latchedSeed))
  hero.append(heroName)
  hero.append(modeHint(modes[0].slots))
  hero.append(bestLine(records.classic))
  const disc = btn('play-disc mode-play')
  disc.setAttribute(
    'aria-label',
    latchedSeed ? `Play Classic with seed ${latchedSeed}` : 'Play Classic',
  )
  wireButtonSound(disc, () => playButtonVoice('heroDisc'))
  disc.addEventListener('click', (event) => {
    event.stopPropagation()
    startGame('classic', seeded())
  })
  hero.append(disc)
  if (records.classic) hero.append(shareButton('classic', records.classic))
  hero.addEventListener('click', () => {
    playButtonVoice('cardTarget')
    startGame('classic', seeded())
  })
  menu.append(hero)

  // the other modes stand in thin rows under one label, same click contract
  const rows = el('div', 'menu-rows')
  rows.append(el('p', 'menu-label', 'More ways to play'))
  for (const { mode, label, slots } of modes.slice(1)) {
    const best = records[mode]
    const row = el('div', 'menu-row')
    const main = el('div', 'menu-row-main')
    const name = el('span', 'mode-name', label)
    if (latchedSeed) name.append(el('span', 'seed-chip', latchedSeed))
    main.append(name)
    main.append(modeHint(slots))
    main.append(bestLine(best))
    row.append(main)
    if (best) row.append(shareButton(mode, best))
    const play = btn('pill-btn', 'Play')
    play.setAttribute(
      'aria-label',
      latchedSeed ? `Play ${label} with seed ${latchedSeed}` : `Play ${label}`,
    )
    wireButtonSound(play, () => playButtonVoice('woodPill'))
    play.addEventListener('click', (event) => {
      event.stopPropagation()
      startGame(mode, seeded())
    })
    row.append(play)
    row.addEventListener('click', () => {
      playButtonVoice('cardTarget')
      startGame(mode, seeded())
    })
    rows.append(row)
  }
  menu.append(rows)

  // the footer carries the seed entry and the two quiet entries, one row
  const footer = el('div', 'menu-footer')
  const seedCard = el('div', 'seed-card')
  const seedInput = document.createElement('input')
  seedInput.className = 'seed-input'
  seedInput.id = 'seed-code'
  seedInput.name = 'seed-code'
  seedInput.placeholder = 'Seed code'
  seedInput.setAttribute('aria-label', 'Seed code')
  if (latchedSeed) seedInput.value = latchedSeed
  const seedBtn = btn('pill-btn', 'Use seed')
  const validSeed = () => normalizeSeedCode(seedInput.value).slice(0, 6)
  // committing latches the sanitized code for the mode entries
  const useSeed = () => {
    const code = validSeed()
    if (code.length === 0) return
    latchedSeed = code
    renderMenu()
    document.getElementById('seed-code')?.focus()
  }
  wireButtonSound(seedBtn, () => {
    if (validSeed().length > 0) playButtonVoice('woodPill')
  })
  seedBtn.addEventListener('click', useSeed)
  seedInput.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter' && validSeed().length > 0) {
      playButtonVoice('woodPill')
      useSeed()
    }
  })
  // filter to the seed alphabet as characters land; an IME composition is
  // sanitized when it commits, never mid-composition. The length cap runs
  // after the filter, and the commit re-sanitizes, so a pasted separated
  // code or a composition confirmed with Enter keeps only its valid characters
  let composing = false
  seedInput.addEventListener('compositionstart', () => {
    composing = true
  })
  seedInput.addEventListener('compositionend', () => {
    composing = false
    seedInput.value = normalizeSeedCode(seedInput.value).slice(0, 6)
  })
  seedInput.addEventListener('input', () => {
    if (composing) return
    seedInput.value = normalizeSeedCode(seedInput.value).slice(0, 6)
  })
  seedCard.append(seedInput, seedBtn)
  if (latchedSeed) {
    const clear = btn('seed-clear', '✕')
    clear.setAttribute('aria-label', 'Clear seed')
    wireButtonSound(clear, () => playButtonVoice('iconBtn'))
    clear.addEventListener('click', () => {
      latchedSeed = null
      renderMenu()
      document.getElementById('seed-code')?.focus()
    })
    seedCard.append(clear)
  }
  footer.append(seedCard)
  const menuActions = el('div', 'menu-pills')
  const helpBtn = btn('ghost-btn', 'How to play')
  wireButtonSound(helpBtn, () => playButtonVoice('ghostPill'))
  helpBtn.addEventListener('click', () => {
    renderHelp()
  })
  const settingsBtn = btn('ghost-btn', 'Settings')
  wireButtonSound(settingsBtn, () => playButtonVoice('ghostPill'))
  settingsBtn.addEventListener('click', () => {
    renderSettings()
  })
  menuActions.append(helpBtn, settingsBtn)
  footer.append(menuActions)
  menu.append(footer)

  app.append(menu)

  // the first-run prompt: both choices mark helpSeen; the menu goes inert
  // while it is up, so the prompt can only leave via an answer
  if (!getSettings().helpSeen) {
    const prompt = buildIntroPrompt(menu)
    menu.inert = true
    app.append(prompt)
    prompt.querySelector<HTMLElement>('.intro-learn')?.focus()
  }
}

type ModeRecord = NonNullable<(typeof records)[Mode]>

// a mode hint reads as three no-break slots joined by " · ", so a wrap never
// splits a slot
function modeHint(slots: readonly [string, string, string]): HTMLElement {
  const hint = el('span', 'mode-hint')
  slots.forEach((slot, index) => {
    if (index > 0) hint.append(document.createTextNode(' · '))
    hint.append(el('span', 'hint-slot', slot))
  })
  return hint
}

function bestLine(best: ModeRecord | undefined): HTMLElement {
  const line = el('span', 'mode-best')
  if (!best) {
    line.textContent = 'No record yet'
    return line
  }
  const slots = [`Best ${best.score}/${TOTAL_CELLS}`]
  if (best.score === TOTAL_CELLS && best.timeTenths !== undefined) {
    slots.push(formatTimeTenths(best.timeTenths))
  }
  slots.forEach((slot, index) => {
    if (index > 0) line.append(document.createTextNode(' · '))
    line.append(el('span', 'best-slot', slot))
  })
  return line
}

function appleArtwork(): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'apple')
  svg.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS(SVG_NS, 'use')
  use.setAttribute('href', '#apple')
  svg.appendChild(use)
  return svg
}

function svgPart(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value)
  return node
}

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '2.4',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
}

function icon(...parts: SVGElement[]): SVGElement {
  const svg = svgPart('svg', { class: 'btn-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' })
  svg.append(...parts)
  return svg
}

const stroke = (d: string): SVGElement => svgPart('path', { d, ...STROKE })

function shareIcon(): SVGElement {
  return icon(
    stroke('M12 15V4M6.5 9.5 12 4l5.5 5.5'),
    stroke('M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'),
  )
}

function againIcon(): SVGElement {
  return icon(
    stroke('M20.3 6.8A8.4 8.4 0 1 0 20.9 13'),
    stroke('M20.6 2.6v4.4H16.2'),
  )
}

function diceIcon(): SVGElement {
  const pip = (cx: number, cy: number): SVGElement =>
    svgPart('circle', { cx: String(cx), cy: String(cy), r: '1.4', fill: 'currentColor' })
  return icon(
    svgPart('rect', { x: '4', y: '4', width: '16', height: '16', rx: '3.5', ...STROKE }),
    pip(8.8, 8.8),
    pip(15.2, 8.8),
    pip(12, 12),
    pip(8.8, 15.2),
    pip(15.2, 15.2),
  )
}

function clockIcon(): SVGElement {
  const svg = svgPart('svg', { class: 'overlay-chip-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' })
  svg.append(
    svgPart('circle', { cx: '12', cy: '12', r: '8.5', ...STROKE }),
    stroke('M12 7.5V12l3 2'),
  )
  return svg
}

function lightbulbIcon(): SVGElement {
  return icon(
    stroke('M12 3.8a6 6 0 0 0-3.4 10.9c.7.5 1.1 1.2 1.2 2h4.4c.1-.8.5-1.5 1.2-2A6 6 0 0 0 12 3.8Z'),
    stroke('M9.9 20h4.2M10.6 22h2.8'),
  )
}

function homeIcon(): SVGElement {
  return icon(
    stroke('M4 11 12 4l8 7'),
    stroke('M6.5 9.8V20h11V9.8'),
    stroke('M9.8 20v-5.2h4.4V20'),
  )
}

function speakerIcon(muted: boolean): SVGElement {
  const cone = svgPart('path', {
    d: 'M11 5 6.5 9H3.5v6h3L11 19V5Z',
    fill: 'currentColor',
    stroke: 'currentColor',
    'stroke-width': '1.6',
    'stroke-linejoin': 'round',
  })
  return muted
    ? icon(cone, stroke('m16 9.5 5 5M21 9.5l-5 5'))
    : icon(cone, stroke('M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8'))
}

function musicNoteIcon(muted: boolean): SVGElement {
  const note = stroke('M9 18V6l10-2v12M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10-3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z')
  return muted ? icon(note, stroke('m3 3 18 18')) : icon(note)
}

function shareButton(mode: Mode, best: ModeRecord): HTMLButtonElement {
  const share = btn('share-btn')
  const label = mode.charAt(0).toUpperCase() + mode.slice(1)
  share.setAttribute('aria-label', `Share ${label} best`)
  share.append(shareIcon())
  share.addEventListener('click', (event) => {
    event.stopPropagation()
    shareResult({
      mode,
      score: best.score,
      digits: best.digits,
      cleared: best.cleared,
      ...(best.timeTenths !== undefined ? { timeTenths: best.timeTenths } : {}),
    })
  })
  return share
}

function buildIntroPrompt(menu: HTMLElement): HTMLElement {
  const overlay = el('div', 'overlay')
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-label', 'New to Fruit Box?')
  const panel = el('div', 'overlay-panel')
  panel.append(el('h2', 'overlay-title', 'New to Fruit Box?'))
  const learn = btn('intro-learn', 'How to play')
  wireButtonSound(learn, () => playButtonVoice('paperBtn'))
  learn.addEventListener('click', () => {
    updateSettings({ helpSeen: true })
    renderHelp()
  })
  const skip = btn('intro-skip', 'Skip')
  wireButtonSound(skip, () => playButtonVoice('paperBtn'))
  skip.addEventListener('click', () => {
    updateSettings({ helpSeen: true })
    menu.inert = false
    overlay.remove()
    menu.querySelector<HTMLElement>('.mode-play')?.focus()
  })
  panel.append(learn, skip)
  overlay.append(panel)
  return overlay
}

function renderSettings(): void {
  stopTimer()
  stopBgm()
  game = null
  view?.destroy()
  view = null
  app.replaceChildren()

  const settings = getSettings()
  const screen = el('div', 'settings')
  const title = el('h1', 'title', 'Settings')
  title.tabIndex = -1
  screen.append(title)

  // the showcase: two apples on a cloth scrap. Display options re-skin them for
  // free (settings apply globally); Motion options play a one-shot mini clear.
  const stage = el('div', 'showcase-stage')
  // a visual demo only: the radio hints carry the same information for AT
  stage.setAttribute('aria-hidden', 'true')
  const stageRow = el('div', 'showcase-row')
  const stageCells = [makeAppleCell('3', 'showcase-cell'), makeAppleCell('7', 'showcase-cell')]
  const stageBand = el('div', 'selection')
  stageBand.hidden = true
  const stagePointer = makePointerCursor()
  stageRow.append(stageCells[0], stageCells[1], stageBand, stagePointer)
  stage.append(stageRow)
  screen.append(stage)

  const choiceRow = (
    group: HTMLElement,
    name: string,
    value: string,
    label: string,
    hint: string,
    checked: boolean,
    onPick: () => void,
    onPreview?: () => void,
  ): void => {
    const row = el('label', 'settings-choice')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = name
    radio.value = value
    radio.checked = checked
    // click fires before change on a fresh pick; a re-click of the active option
    // fires click only. Deferring one task tells the two apart without relying
    // on event order, so a re-click replays the preview.
    let changeFired = false
    radio.addEventListener('change', () => {
      changeFired = true
      playButtonVoice('selectRow')
      onPick()
      onPreview?.()
    })
    radio.addEventListener('click', () => {
      if (onPreview === undefined) return
      window.setTimeout(() => {
        if (!changeFired) {
          playButtonVoice('selectRow')
          onPreview()
        }
        changeFired = false
      }, 0)
    })
    const text = el('span', 'settings-text')
    text.append(el('span', 'settings-label', label), el('span', 'settings-hint', hint))
    row.append(radio, text)
    group.append(row)
  }

  const displayGroup = el('fieldset', 'settings-group')
  displayGroup.append(el('legend', undefined, 'Display'))
  const colorOptions: { value: Settings['colors']; label: string; hint: string }[] = [
    { value: 'normal', label: 'Normal', hint: 'The standard look' },
    { value: 'light', label: 'Light colors', hint: 'Paler, softer apples that are easier on the eyes' },
    { value: 'high', label: 'High contrast', hint: 'Darker text, bolder outlines' },
  ]
  for (const { value, label, hint } of colorOptions) {
    choiceRow(displayGroup, 'colors', value, label, hint, settings.colors === value, () =>
      updateSettings({ colors: value }),
    )
  }

  const motionGroup = el('fieldset', 'settings-group')
  motionGroup.append(el('legend', undefined, 'Motion'))
  const motionOptions: { value: Settings['motion']; label: string; hint: string }[] = [
    { value: 'auto', label: 'Auto', hint: "Follow your device's setting" },
    { value: 'on', label: 'Reduced', hint: 'No animations — apples vanish instantly' },
    { value: 'off', label: 'Full', hint: 'Play all animations' },
  ]
  for (const { value, label, hint } of motionOptions) {
    choiceRow(
      motionGroup,
      'motion',
      value,
      label,
      hint,
      settings.motion === value,
      () => updateSettings({ motion: value }),
      () => playShowcase(stage, stageCells, stageBand, stagePointer),
    )
  }

  // Sound: instant auditory feedback, no layout shift, so it sits with Display
  // and Motion above Zoom (which rescales page geometry)
  if (settings.sfxVolume > 0) lastAudibleSfxVolume = settings.sfxVolume
  if (settings.musicVolume > 0) lastAudibleMusicVolume = settings.musicVolume
  const soundGroup = el('fieldset', 'settings-group')
  soundGroup.append(el('legend', undefined, 'Sound'))

  const soundRow = (opts: {
    inputId: string
    inputName: string
    muteLabel: string
    sliderLabel: string
    icon: (muted: boolean) => SVGElement
    read: () => { volume: number; muted: boolean }
    write: (patch: { volume?: number; muted?: boolean }) => void
    getLastAudible: () => number
    setLastAudible: (v: number) => void
    stopPreview: () => void
    preview: () => void
  }): HTMLElement => {
    const row = el('div', 'settings-sound-row')
    const muteToggle = btn('share-btn')
    muteToggle.setAttribute('aria-label', opts.muteLabel)
    const volumeSlider = document.createElement('input')
    volumeSlider.type = 'range'
    volumeSlider.id = opts.inputId
    volumeSlider.name = opts.inputName
    volumeSlider.min = '0'
    volumeSlider.max = '200'
    volumeSlider.step = '5'
    volumeSlider.setAttribute('aria-label', opts.sliderLabel)
    const volumeReadout = el('span', 'settings-sound-value')
    const syncRow = () => {
      const s = opts.read()
      const off = s.muted || s.volume === 0
      muteToggle.replaceChildren(opts.icon(off))
      muteToggle.setAttribute('aria-pressed', String(off))
      volumeSlider.value = String(s.volume)
      volumeReadout.textContent = off ? 'Off' : `${s.volume}%`
    }
    // Commits on click (not pointerdown) so a touch scroll or drag-off cancels;
    // unmuting confirms after the mute gate lifts, while muting goes silent at once
    muteToggle.addEventListener('click', () => {
      const s = opts.read()
      if (s.muted || s.volume === 0) {
        const restored = s.volume > 0 ? s.volume : opts.getLastAudible()
        opts.write({ muted: false, volume: restored })
        syncRow()
        playButtonVoice('iconBtn')
        return
      }
      opts.setLastAudible(s.volume)
      opts.write({ muted: true })
      opts.stopPreview()
      syncRow()
    })
    volumeSlider.value = String(opts.read().volume)
    volumeSlider.addEventListener('input', () => {
      const level = Number(volumeSlider.value)
      if (level > 0) opts.setLastAudible(level)
      opts.write({ volume: level, muted: level === 0 })
      if (level === 0) opts.stopPreview()
      syncRow()
    })
    volumeSlider.addEventListener('change', () => {
      if (!opts.read().muted) opts.preview()
    })
    syncRow()
    row.append(muteToggle, volumeSlider, volumeReadout)
    return row
  }

  soundGroup.append(
    soundRow({
      inputId: 'sfx-volume',
      inputName: 'sfxVolume',
      muteLabel: 'Mute sound effects',
      sliderLabel: 'Sound effects volume',
      icon: speakerIcon,
      read: () => ({ volume: getSettings().sfxVolume, muted: getSettings().sfxMuted }),
      write: (patch) =>
        updateSettings({
          ...(patch.volume !== undefined ? { sfxVolume: patch.volume } : {}),
          ...(patch.muted !== undefined ? { sfxMuted: patch.muted } : {}),
        }),
      getLastAudible: () => lastAudibleSfxVolume,
      setLastAudible: (v) => { lastAudibleSfxVolume = v },
      stopPreview: stopSfxPreview,
      preview: playSfxPreview,
    }),
    soundRow({
      inputId: 'music-volume',
      inputName: 'musicVolume',
      muteLabel: 'Mute music',
      sliderLabel: 'Music volume',
      icon: musicNoteIcon,
      read: () => ({ volume: getSettings().musicVolume, muted: getSettings().musicMuted }),
      write: (patch) =>
        updateSettings({
          ...(patch.volume !== undefined ? { musicVolume: patch.volume } : {}),
          ...(patch.muted !== undefined ? { musicMuted: patch.muted } : {}),
        }),
      getLastAudible: () => lastAudibleMusicVolume,
      setLastAudible: (v) => { lastAudibleMusicVolume = v },
      stopPreview: stopBgm,
      preview: playBgmPreview,
    }),
  )

  const musicGroup = el('fieldset', 'settings-group')
  musicGroup.append(el('legend', undefined, 'Music'))
  for (const track of BGM_TRACKS) {
    choiceRow(
      musicGroup,
      'bgmTrack',
      track.id,
      track.label,
      track.hint,
      settings.bgmTrack === track.id,
      () => updateSettings({ bgmTrack: track.id }),
      () => {
        const s = getSettings()
        if (!s.musicMuted && s.musicVolume > 0) playBgmPreview()
      },
    )
  }

  const zoomGroup = el('fieldset', 'settings-group')
  zoomGroup.append(el('legend', undefined, 'Zoom'))
  const zoomRow = el('div', 'settings-choice settings-zoom')
  const zoomText = el('span', 'settings-text')
  // a span, not a label: clicking the text must not open the dropdown —
  // the select is the row's only hit area (unlike the radio rows)
  const zoomLabel = el('span', 'settings-label', 'App size')
  zoomLabel.id = 'zoom-select-label'
  zoomText.append(zoomLabel, el('span', 'settings-hint', 'Make everything bigger or smaller'))
  const zoomSelect = document.createElement('select')
  zoomSelect.id = 'zoom-select'
  zoomSelect.name = 'zoom'
  zoomSelect.setAttribute('aria-labelledby', 'zoom-select-label')
  for (const level of ZOOM_LEVELS) {
    const option = document.createElement('option')
    option.value = String(level)
    option.textContent = `${level}%`
    zoomSelect.append(option)
  }
  zoomSelect.value = String(settings.zoom)
  zoomSelect.addEventListener('change', () => {
    updateSettings({ zoom: Number(zoomSelect.value) })
    playButtonVoice('selectRow')
  })
  zoomRow.append(zoomText, zoomSelect)
  zoomGroup.append(zoomRow)

  const back = btn('settings-back', 'Back')
  wireButtonSound(back, () => playButtonVoice('paperBtn'))
  back.addEventListener('click', () => {
    renderMenu()
  })

  screen.append(displayGroup, motionGroup, soundGroup, musicGroup, zoomGroup, back)
  app.append(screen)
  title.focus()
}

function renderHelp(): void {
  stopTimer()
  stopBgm()
  game = null
  view?.destroy()
  view = null
  app.replaceChildren()

  const screen = el('div', 'help')
  const title = el('h1', 'title', 'How to play')
  title.tabIndex = -1
  screen.append(title)

  const scenePlays = new Map<Element, () => void>()
  // each scene auto-plays once when it scrolls into view; Back disconnects
  const helpObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        helpObserver.unobserve(entry.target)
        scenePlays.get(entry.target)?.()
      }
    },
    { threshold: 0.5 },
  )
  const sceneFigure = (spec: HelpSceneSpec): HTMLElement => {
    const scene = buildHelpScene(spec)
    const replay = btn('help-replay', 'Replay animation')
    wireButtonSound(replay, () => playButtonVoice('paperBtn'))
    replay.addEventListener('click', () => {
      scene.play()
    })
    const figure = el('div', 'help-figure')
    figure.append(scene.root, replay)
    scenePlays.set(scene.root, scene.play)
    // Reduced motion is the static end frame from first paint, never a
    // scroll-triggered state jump; the rAF waits for attach, because offset
    // geometry reads 0 on a detached subtree
    if (motionReduced()) requestAnimationFrame(() => scene.play())
    else helpObserver.observe(scene.root)
    return figure
  }
  const section = (heading: string, ...children: (HTMLElement | string)[]): HTMLElement => {
    const s = el('section', 'help-section')
    s.append(el('h2', undefined, heading))
    for (const child of children) {
      s.append(typeof child === 'string' ? el('p', undefined, child) : child)
    }
    return s
  }

  screen.append(
    section(
      'The move',
      'Drag anywhere on the board to draw a box. Let go when the numbers add up to 10 to clear them. On a touch screen, one finger draws and two fingers scroll.',
      sceneFigure(HELP_SCENES.move),
    ),
    section(
      'Seeds',
      "Menu games show a 6-character seed at the top. Type a friend's seed and press Use seed to play the same board.",
    ),
  )

  const back = btn('help-back', 'Back')
  wireButtonSound(back, () => playButtonVoice('paperBtn'))
  back.addEventListener('click', () => {
    helpObserver.disconnect()
    updateSettings({ helpSeen: true })
    renderMenu()
  })
  screen.append(back)
  app.append(screen)
  title.focus()
}

function startGame(mode: Mode, options: { seed?: string; board?: Board } = {}): void {
  game = createGame({ mode, seed: options.seed, board: options.board })
  currentDigits = game.board.cells.map((cell) => String(cell)).join('')
  replayBoard = options.board
    ? { rows: options.board.rows, cols: options.board.cols, cells: options.board.cells.slice() }
    : null
  app.replaceChildren()

  const screen = el('div', 'game-screen')
  screen.append(renderHud(mode))
  const boardHost = el('div', 'board-host')
  screen.append(boardHost)
  const banner = el('div', 'banner')
  banner.hidden = true
  banner.setAttribute('role', 'alert')
  boardHost.append(banner)
  const live = el('div', 'visually-hidden')
  live.setAttribute('aria-live', 'polite')
  screen.append(live)
  const overlay = el('div', 'overlay')
  overlay.hidden = true
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-label', 'Game over')
  screen.append(overlay)
  app.append(screen)

  view?.destroy()
  view = new BoardView(boardHost, game.board, commit, {
    timer: game.timeLeft !== null,
  })
  updateHud()
  // a board that opens with no move raises the stuck alert at once
  if (game.stuck) showBanner()
  if (game.timeLeft !== null) startTimer()
  if (game.status === 'playing') startBgm()
}

function renderHud(mode: Mode): HTMLElement {
  const hud = el('div', 'hud')
  const idle = el('span', 'hud-idle')
  idle.append(el('span', 'hud-mode', mode.toUpperCase()))
  if (game?.seed) idle.append(el('span', 'hud-seed', game.seed))
  hud.append(idle)
  const scoreChip = el('span', 'hud-score')
  const scoreNum = el('span', 'hud-score-num')
  scoreChip.append(el('span', 'visually-hidden', 'Score '), scoreNum)
  hud.append(scoreChip)
  const actions = el('div', 'hud-actions')

  const undo = btn('hud-undo')
  undo.append(document.createTextNode('Undo'), el('span', 'hud-quota'))
  wireButtonSound(undo, () => {
    if (game && canUndo(game)) playToolVoice('undo')
  })
  undo.addEventListener('click', () => {
    if (!game) return
    const result = undoMove(game)
    if (result.event.type !== 'undo') return
    game = result.state
    view?.setBoard(game.board)
    view?.setHint(hintOnBoard(game))
    hideBanner()
    updateHud()
  })

  const hint = btn('hud-hint')
  hint.append(document.createTextNode('Hint'), el('span', 'hud-quota'))
  wireButtonSound(hint, () => {
    if (game && canHint(game)) playToolVoice('hint')
  })
  hint.addEventListener('click', () => {
    if (!game || !view) return
    const { state } = useHint(game)
    game = state
    view.setHint(hintOnBoard(game))
    updateHud()
  })

  const end = btn('hud-end', 'End')
  wireButtonSound(end, () => {
    if (game) playButtonVoice('paperBtn')
  })
  end.addEventListener('click', () => {
    if (!game) return
    if (game.status === 'over') {
      // the same top-right button is the way back to the results once the game is over
      const overlay = document.querySelector<HTMLElement>('.overlay')
      if (overlay) {
        overlayMotion.open(overlay)
        overlay.querySelector<HTMLElement>('.overlay-again')?.focus()
      }
      return
    }
    game = endGame(game)
    finish()
  })

  actions.append(undo, hint, end)
  hud.append(actions)
  hudSync = createHudSync({
    scoreChip,
    scoreNum,
    undo,
    hint,
    end,
    setTimerFill: (ratio) => view?.setTimerFill(ratio),
  })
  return hud
}

function announce(message: string): void {
  // the score chip also carries a visually-hidden "Score" label, so the live
  // region must be selected by its defining attribute, never the utility class
  const live = document.querySelector('[aria-live]')
  if (live) live.textContent = message
}

function updateHud(): void {
  if (!game || !hudSync) return
  hudSync({
    score: game.score,
    totalCells: TOTAL_CELLS,
    timeRatio: game.timeLeft !== null && game.timeGranted !== null ? game.timeLeft / game.timeGranted : null,
    undoLeft: game.undoLeft,
    hintLeft: game.hintLeft,
    undoDisabled: !canUndo(game),
    hintDisabled: !canHint(game),
    over: game.status === 'over',
  })
}

function commit(rect: Rect | null): void {
  if (!game || !view || game.status !== 'playing') return
  if (rect === null) {
    // a release enclosing no cell centers still cleared nothing, so it gets the same failure cue
    playInvalid()
    return
  }
  const result = applySelection(game, rect)
  game = result.state
  if (result.event.type !== 'cleared') {
    playInvalid()
    announce("Doesn't add up to 10")
  } else {
    playClear()
    announce(`Cleared ${result.event.count} apples. Score ${game.score}`)
    view.setBoard(game.board)
    view.setHint(hintOnBoard(game))
  }
  updateHud()
  if (game.stuck) showBanner()
  if (game.status === 'over') finish()
}

function showBanner(): void {
  if (!game) return
  const banner = document.querySelector<HTMLElement>('.banner')
  if (!banner) return
  if (banner.hidden) playStuckCue()
  banner.replaceChildren(el('span', 'banner-text', 'No moves left'))
  // role="alert" announces on unhide — a live-region write here would double-announce
  banner.hidden = false
}

function hideBanner(): void {
  const banner = document.querySelector<HTMLElement>('.banner')
  if (banner) banner.hidden = true
}

function finish(): void {
  if (!game) return
  stopTimer()
  stopBgm()
  hideBanner()
  // play-time marks are stale once the game is over: the finished board renders clean
  view?.clearMarks()
  updateHud()
  const mode = game.mode

  const payload = payloadFromGame(game, currentDigits)
  const date = new Date().toISOString().slice(0, 10)
  const next = updateBest(records, mode, {
    score: payload.score,
    cleared: payload.cleared,
    digits: payload.digits,
    date,
    ...(payload.timeTenths !== undefined ? { timeTenths: payload.timeTenths } : {}),
  })
  const isNewBest = next !== records
  records = next
  if (isNewBest) saveRecords(records)

  const overlay = document.querySelector<HTMLElement>('.overlay')
  if (!overlay) return
  overlay.replaceChildren()
  const summary = buildEndSummary(game, isNewBest, TOTAL_CELLS)
  const endingKind: EndingKind =
    summary.title === 'Perfect!' ? 'perfect' : summary.title === 'No moves left' ? 'stuck' : 'over'
  playEndStinger(endingKind, summary.chips.some((chip) => chip.kind === 'best'))
  overlay.setAttribute('aria-label', summary.title)
  const panel = el('div', 'overlay-panel')

  const close = btn('share-btn overlay-close', '✕')
  close.setAttribute('aria-label', 'Close')
  wireButtonSound(close, () => playButtonVoice('iconBtn'))
  panel.append(close)

  // same #apple symbol and digit shadow token as the board, so every Display
  // mode re-skins the medallion identically to the apples behind it
  const medallion = el('div', 'overlay-medallion')
  medallion.append(appleArtwork())
  const lockup = el('div', 'overlay-medal-lockup')
  lockup.append(
    el('span', 'visually-hidden', 'Score '),
    el('span', 'overlay-medal-n', String(summary.score)),
    el('span', 'visually-hidden', ` of ${summary.totalCells}`),
  )
  medallion.append(lockup)
  panel.append(medallion)
  panel.append(el('h2', 'overlay-title', summary.title))

  if (summary.chips.length > 0) {
    const meta = el('div', 'overlay-meta')
    for (const chip of summary.chips) {
      const pill = el('span', `overlay-chip overlay-chip-${chip.kind}`, chip.label)
      if (chip.kind === 'time') pill.prepend(clockIcon())
      meta.append(pill)
    }
    panel.append(meta)
  }

  const again = btn('overlay-again', 'Play again')
  again.prepend(againIcon())
  wireButtonSound(again, () => playButtonVoice('primaryWood'))
  again.addEventListener('click', () => {
    const replay = game?.seed ? { seed: game.seed } : replayBoard ? { board: replayBoard } : {}
    startGame(mode, replay)
  })
  const fresh = btn('overlay-fresh', 'New game')
  fresh.prepend(diceIcon())
  wireButtonSound(fresh, () => playButtonVoice('paperBtn'))
  fresh.addEventListener('click', () => {
    clearResultUrl()
    startGame(mode)
  })

  const share = btn('share-btn overlay-share')
  share.setAttribute('aria-label', 'Share result')
  share.append(shareIcon())
  share.addEventListener('click', () => shareResult(payload))

  const reveal = btn('share-btn overlay-reveal')
  // the board is frozen once over, so its valid boxes are computed once: with
  // none left there is nothing to reveal and the toggle dims and disables
  const boxes = findValidBoxes(game.board)
  reveal.disabled = boxes.length === 0
  reveal.setAttribute('aria-label', 'Reveal solution')
  reveal.setAttribute('aria-pressed', 'false')
  reveal.append(lightbulbIcon())
  wireButtonSound(reveal, () => {
    if (overlay.classList.contains('is-open')) playButtonVoice('iconBtn')
  })
  reveal.addEventListener('click', () => {
    // ignore presses during the exit fade so a double-click cannot undo the reveal
    if (!overlay.classList.contains('is-open')) return
    const on = reveal.getAttribute('aria-pressed') === 'true'
    if (on) {
      view?.clearMarks()
      reveal.setAttribute('aria-pressed', 'false')
      return
    }
    view?.showReveal(boxes)
    reveal.setAttribute('aria-pressed', 'true')
    // reveal = view board + marks: the overlay gets out of the way
    overlayMotion.close(overlay, () => {})
  })

  const menu = btn('share-btn overlay-menu')
  menu.setAttribute('aria-label', 'Menu')
  menu.append(homeIcon())
  wireButtonSound(menu, () => playButtonVoice('iconBtn'))
  menu.addEventListener('click', () => {
    clearResultUrl()
    renderMenu()
  })

  // dismissing the dialog leaves the board as it is — marks included;
  // clearing them is the Reveal toggle's job
  close.addEventListener('click', () => {
    overlayMotion.close(overlay, () => {
      // a screen switch during the exit fade must not pull focus back to the HUD
      if (game?.status === 'over' && overlay.isConnected) {
        document.querySelector<HTMLElement>('.hud-end')?.focus()
      }
    })
  })

  const pair = el('div', 'overlay-pair')
  pair.append(again, fresh)
  const icons = el('div', 'overlay-icons')
  icons.append(share, reveal, menu)
  panel.append(pair, icons)
  overlay.append(panel)
  overlayMotion.open(overlay)
  again.focus()
}

function startTimer(): void {
  lastTimestamp = performance.now()
  const step = (timestamp: number) => {
    if (!game) return
    const delta = timestamp - lastTimestamp
    lastTimestamp = timestamp
    if (game.status === 'playing' && game.timeLeft !== null) {
      game = tick(game, delta)
      updateHud()
      if (game.status === 'over') {
        finish()
        return
      }
    }
    if (game.status === 'playing') {
      rafId = requestAnimationFrame(step)
    }
  }
  rafId = requestAnimationFrame(step)
}

function stopTimer(): void {
  cancelAnimationFrame(rafId)
}

// Leaving a result link for the menu or a fresh random board clears the old
// result from the address bar; Play this board keeps it because the URL still
// names the board being played.
function clearResultUrl(): void {
  if (matchResultPath(location.pathname) !== null) history.replaceState(null, '', '/')
}

function renderResult(payload: SharePayload | null): void {
  stopTimer()
  stopBgm()
  game = null
  view?.destroy()
  view = null
  app.replaceChildren()

  const screen = el('div', 'result-screen')
  const card = el('div', 'result-card')

  if (payload === null) {
    card.classList.add('result-card-invalid')
    card.append(el('h1', 'result-title', 'Fruit Box'))
    card.append(el('p', 'result-sub', "This result link isn't valid."))
    const menu = btn('result-back pill-btn', 'Back to menu')
    wireButtonSound(menu, () => playButtonVoice('woodPill'))
    menu.addEventListener('click', () => {
      clearResultUrl()
      renderMenu()
    })
    card.append(menu)
    screen.append(card)
    app.append(screen)
    menu.focus()
    return
  }

  const modeLabel = payload.mode.charAt(0).toUpperCase() + payload.mode.slice(1)
  const timeTenths = perfectTimeTenths(payload)
  if (timeTenths !== undefined) card.classList.add('result-card-timed')
  const head = el('div', 'result-head')
  head.append(el('span', 'result-mode', modeLabel))
  const score = el('p', 'result-score')
  score.append(
    el('span', 'result-score-num', String(payload.score)),
    el('span', 'result-score-of', `/ ${TOTAL_CELLS}`),
  )
  head.append(score)
  if (timeTenths !== undefined) {
    const time = el(
      'span',
      'overlay-chip overlay-chip-time result-time-chip',
      `Time ${formatTimeTenths(timeTenths)}`,
    )
    time.prepend(clockIcon())
    head.append(time)
  }
  card.append(head)

  const boardHost = el('div', 'board-host')
  card.append(boardHost)
  view = new BoardView(boardHost, boardFromPayload(payload), () => {}, {
    interactive: false,
    timer: false,
  })

  const actions = el('div', 'result-actions')
  const playBoard = btn('result-play-board', 'Play this board')
  wireButtonSound(playBoard, () => playButtonVoice('primaryWood'))
  playBoard.addEventListener('click', () => {
    const cells = Array.from({ length: TOTAL_CELLS }, (_, i) => Number(payload.digits[i]))
    const board: Board = { rows: BOARD_ROWS, cols: BOARD_COLS, cells }
    startGame(payload.mode, { board })
  })
  const play = btn('result-play', 'New board')
  wireButtonSound(play, () => playButtonVoice('paperBtn'))
  play.addEventListener('click', () => {
    clearResultUrl()
    startGame(payload.mode)
  })
  const menu = btn('result-menu', 'Menu')
  wireButtonSound(menu, () => playButtonVoice('paperBtn'))
  menu.addEventListener('click', () => {
    clearResultUrl()
    renderMenu()
  })
  actions.append(playBoard, play, menu)
  card.append(actions)

  screen.append(card)
  app.append(screen)
  playBoard.focus()
}

initSettings()
initBoardOrientation()

const bootCode = matchResultPath(location.pathname)
if (bootCode !== null) {
  renderResult(decodeShareCode(bootCode))
} else {
  renderMenu()
}

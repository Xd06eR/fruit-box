import './styles.css'

import {
  applySelection,
  createGame,
  endGame,
  normalizeSeedCode,
  sampleSolution,
  tick,
  undoMove,
  useHint,
  BOARD_COLS,
  BOARD_ROWS,
} from '@/features/game'
import type { Board, GameState, Mode, Rect } from '@/features/game'
import { boardFromPayload, decodeShareCode, parseRecords, payloadFromGame, updateBest } from '@/features/records'
import type { Records, SharePayload } from '@/features/records'

import { initBoardOrientation } from './boardOrientation'
import { BoardView } from './boardView'
import { HELP_SCENES } from './helpScenes'
import type { HelpSceneSpec } from './helpScenes'
import { playClear, playClick, playInvalid } from './sound'
import { shareResultLink } from './shareLink'
import { getSettings, initSettings, motionReduced, updateSettings, ZOOM_LEVELS } from './settings'
import type { Settings } from './settings'
import { sampleDirections, sampleThrow } from './throw'

const STORAGE_KEY = 'fruit-box.records.v1'
const TOTAL_CELLS = BOARD_ROWS * BOARD_COLS
const RESULT_PATH = /^\/r\/([A-Za-z0-9_-]+)$/
const SVG_NS = 'http://www.w3.org/2000/svg'
const MODE_TIME_LIMIT: Partial<Record<Mode, number>> = {
  classic: 120_000,
  blitz: 60_000,
}

const appRoot = document.getElementById('app')
if (!appRoot) throw new Error('missing #app root')
const app = appRoot

let records = loadRecords()
let game: GameState | null = null
let view: BoardView | null = null
// set while a hint mark is on the board: pressing Hint again would re-pick
// the identical rectangle and burn a quota, so the press is a no-op
let hintShowing = false
// the seed latch: a committed code deals that board from every mode entry
// until cleared; session memory only, a reload resets it
let latchedSeed: string | null = null
// a board-override game's opening board, copied at start for the overlay's
// replay — createGame stores a passed board by reference, so replay keeps
// its own copy
let replayBoard: { board: Board; solution: Rect[] } | null = null
let rafId = 0
let lastTimestamp = 0
let currentDigits = ''

function el(tag: string, className?: string, text?: string): HTMLElement {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function btn(className?: string, text?: string): HTMLButtonElement {
  return el('button', className, text) as HTMLButtonElement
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

function loadRecords(): Records {
  try {
    return parseRecords(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch (error) {
    console.error('failed to load records', error)
    return {}
  }
}

function saveRecords(next: Records): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (error) {
    console.error('failed to save records', error)
  }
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
  shareResultLink(payload)
    .then(() => {
      playClick()
      toast('Link copied to clipboard')
    })
    .catch((error: unknown) => {
      console.error('share failed', error)
      playInvalid()
      toast('Share failed', true)
    })
}

function renderMenu(): void {
  stopTimer()
  game = null
  view?.destroy()
  view = null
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
  disc.addEventListener('click', (event) => {
    event.stopPropagation()
    startGame('classic', seeded())
  })
  hero.append(disc)
  if (records.classic) hero.append(shareButton('classic', records.classic))
  hero.addEventListener('click', () => startGame('classic', seeded()))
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
    if (latchedSeed) play.setAttribute('aria-label', `Play ${label} with seed ${latchedSeed}`)
    play.addEventListener('click', (event) => {
      event.stopPropagation()
      startGame(mode, seeded())
    })
    row.append(play)
    row.addEventListener('click', () => startGame(mode, seeded()))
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
  // committing latches the sanitized code for the mode entries
  const useSeed = () => {
    const code = normalizeSeedCode(seedInput.value).slice(0, 6)
    if (code.length === 0) return
    playClick()
    latchedSeed = code
    renderMenu()
    document.getElementById('seed-code')?.focus()
  }
  seedBtn.addEventListener('click', useSeed)
  seedInput.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') useSeed()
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
    clear.addEventListener('click', () => {
      playClick()
      latchedSeed = null
      renderMenu()
      document.getElementById('seed-code')?.focus()
    })
    seedCard.append(clear)
  }
  footer.append(seedCard)
  const menuActions = el('div', 'menu-pills')
  const helpBtn = btn('ghost-btn', 'How to play')
  helpBtn.addEventListener('click', () => {
    playClick()
    renderHelp()
  })
  const settingsBtn = btn('ghost-btn', 'Settings')
  settingsBtn.addEventListener('click', () => {
    playClick()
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
  return el('span', 'mode-best', best ? `Best ${best.score}/${TOTAL_CELLS}` : 'No record yet')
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

function shareButton(mode: Mode, best: ModeRecord): HTMLButtonElement {
  const share = btn('share-btn')
  const label = mode.charAt(0).toUpperCase() + mode.slice(1)
  share.setAttribute('aria-label', `Share ${label} best`)
  share.append(shareIcon())
  share.addEventListener('click', (event) => {
    event.stopPropagation()
    shareResult({ mode, score: best.score, digits: best.digits, cleared: best.cleared })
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
  learn.addEventListener('click', () => {
    playClick()
    updateSettings({ helpSeen: true })
    renderHelp()
  })
  const skip = btn('intro-skip', 'Skip')
  skip.addEventListener('click', () => {
    playClick()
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
      playClick()
      onPick()
      onPreview?.()
    })
    radio.addEventListener('click', () => {
      if (onPreview === undefined) return
      window.setTimeout(() => {
        if (!changeFired) {
          playClick()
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

  const motionGroup = el('fieldset', 'settings-group')
  motionGroup.append(el('legend', undefined, 'Motion'))
  const motionOptions: { value: Settings['motion']; label: string; hint: string }[] = [
    { value: 'auto', label: 'Auto', hint: 'Follows your device\'s motion setting' },
    { value: 'on', label: 'Reduced', hint: 'No throw animation — apples vanish instantly' },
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

  const displayGroup = el('fieldset', 'settings-group')
  displayGroup.append(el('legend', undefined, 'Display'))
  const colorOptions: { value: Settings['colors']; label: string; hint: string }[] = [
    { value: 'normal', label: 'Normal', hint: 'The standard look' },
    { value: 'light', label: 'Light colors', hint: 'Paler, softer apples that are easier on the eyes' },
    { value: 'high', label: 'High contrast', hint: 'Darker text and stronger outlines' },
  ]
  for (const { value, label, hint } of colorOptions) {
    choiceRow(displayGroup, 'colors', value, label, hint, settings.colors === value, () =>
      updateSettings({ colors: value }),
    )
  }

  const zoomGroup = el('fieldset', 'settings-group')
  zoomGroup.append(el('legend', undefined, 'Zoom'))
  const zoomRow = el('div', 'settings-choice')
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
    playClick()
  })
  zoomRow.append(zoomText, zoomSelect)
  zoomGroup.append(zoomRow)

  const back = btn('settings-back', 'Back')
  back.addEventListener('click', () => {
    playClick()
    renderMenu()
  })

  screen.append(motionGroup, displayGroup, zoomGroup, back)
  app.append(screen)
  title.focus()
}

function renderHelp(): void {
  stopTimer()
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
    replay.addEventListener('click', () => {
      playClick()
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

  const modesTable = document.createElement('table')
  modesTable.className = 'help-table'
  const modeLabels = ['Mode', 'Time', 'Undo', 'Hint']
  const headRow = document.createElement('tr')
  for (const label of modeLabels) {
    const th = document.createElement('th')
    th.textContent = label
    headRow.append(th)
  }
  const thead = document.createElement('thead')
  thead.append(headRow)
  const tbody = document.createElement('tbody')
  const modeRows = [
    ['Classic', '120 seconds', '3 per game', '3 per game'],
    ['Blitz', '60 seconds · +1s back per clear', '3 per game', '3 per game'],
    ['Zen', 'Untimed', 'Unlimited', 'Unlimited'],
  ]
  for (const row of modeRows) {
    const tr = document.createElement('tr')
    row.forEach((cellText, i) => {
      const td = document.createElement('td')
      td.textContent = cellText
      // stacked layout below the table's fit floor reads the label from here
      if (i > 0) td.dataset.label = modeLabels[i]
      tr.append(td)
    })
    tbody.append(tr)
  }
  modesTable.append(thead, tbody)

  screen.append(
    section('The goal', 'Clear apples by enclosing groups whose numbers add up to exactly 10.'),
    section(
      'The drag',
      'Press and drag anywhere on the board to draw a rectangle. Every apple inside gets a yellow edge. On a touchscreen, one finger draws the box; two fingers scroll the page.',
      sceneFigure(HELP_SCENES.drag),
    ),
    section(
      'The release',
      'The rectangle turns red the moment the numbers inside total exactly 10 — release to clear them. Any other total clears nothing.',
      sceneFigure(HELP_SCENES.release),
    ),
    section(
      'Gaps are fine',
      "Apples don't need to touch. Cleared cells stay empty, count as 0, and never block a rectangle — only the apples inside count.",
      sceneFigure(HELP_SCENES.gaps),
    ),
    section('Scoring', '1 point per cleared apple. Clear all 170 for a Perfect!'),
    section(
      'Modes and tools',
      modesTable,
      'Hint marks the largest rectangle that still totals 10. When no rectangle remains, the game offers Undo or End.',
    ),
    section(
      'Seeds',
      "Each game you start from the menu deals from a 6-character seed shown in the HUD. Type a friend's seed on the menu, press Use seed, and every mode plays the identical board.",
    ),
  )

  const back = btn('help-back', 'Back')
  back.addEventListener('click', () => {
    playClick()
    helpObserver.disconnect()
    updateSettings({ helpSeen: true })
    renderMenu()
  })
  screen.append(back)
  app.append(screen)
  title.focus()
}

function startGame(
  mode: Mode,
  options: { seed?: string; board?: Board; solution?: Rect[] } = {},
): void {
  game = createGame({ mode, seed: options.seed, board: options.board, solution: options.solution })
  currentDigits = game.board.cells.map((cell) => String(cell)).join('')
  hintShowing = false
  replayBoard = options.board
    ? {
        board: {
          rows: options.board.rows,
          cols: options.board.cols,
          cells: options.board.cells.slice(),
        },
        solution: options.solution ?? [],
      }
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
    timer: MODE_TIME_LIMIT[mode] !== undefined,
  })
  updateHud()
  if (game.timeLeft !== null) startTimer()
}

function renderHud(mode: Mode): HTMLElement {
  const hud = el('div', 'hud')
  const idle = el('span', 'hud-idle')
  idle.append(el('span', 'hud-mode', mode.toUpperCase()))
  if (game?.seed) idle.append(el('span', 'hud-seed', game.seed))
  hud.append(idle)
  const scoreChip = el('span', 'hud-score')
  scoreChip.append(el('span', 'visually-hidden', 'Score '), el('span', 'hud-score-num'))
  hud.append(scoreChip)
  const actions = el('div', 'hud-actions')

  const undo = btn('hud-undo')
  undo.append(document.createTextNode('Undo'), el('span', 'hud-quota'))
  undo.addEventListener('click', () => {
    if (!game) return
    const result = undoMove(game)
    if (result.event.type !== 'undo') return
    playClick()
    game = result.state
    view?.setBoard(game.board)
    view?.clearMarks()
    hintShowing = false
    hideBanner()
    updateHud()
  })

  const hint = btn('hud-hint')
  hint.append(document.createTextNode('Hint'), el('span', 'hud-quota'))
  hint.addEventListener('click', () => {
    if (!game || !view) return
    if (hintShowing) return
    const { state, hint: rect } = useHint(game)
    game = state
    if (rect) {
      playClick()
      view.showHint(rect)
      hintShowing = true
    }
    updateHud()
  })

  const end = btn('hud-end', 'End')
  end.addEventListener('click', () => {
    if (!game) return
    playClick()
    if (game.status === 'over') {
      // the same top-right button is the way back to the results once the game is over
      const overlay = document.querySelector<HTMLElement>('.overlay')
      if (overlay) {
        overlay.hidden = false
        overlay.querySelector<HTMLElement>('.overlay-again')?.focus()
      }
      return
    }
    game = endGame(game)
    finish()
  })

  actions.append(undo, hint, end)
  hud.append(actions)
  return hud
}

function hudNode<T extends HTMLElement = HTMLElement>(className: string): T {
  const node = document.querySelector<T>(`.${className}`)
  if (!node) throw new Error(`missing .${className} in the current screen`)
  return node
}

// the slot is built by renderHud; updateHud only writes the numeral (∞ for Zen)
function setHudQuota(button: HTMLButtonElement, left: number | null): void {
  const slot = button.querySelector('.hud-quota')
  if (slot === null) throw new Error('missing .hud-quota in a HUD action')
  slot.textContent = left === null ? '∞' : String(left)
  slot.classList.toggle('unlimited', left === null)
}

function announce(message: string): void {
  // the score chip also carries a visually-hidden "Score" label, so the live
  // region must be selected by its defining attribute, never the utility class
  const live = document.querySelector('[aria-live]')
  if (live) live.textContent = message
}

function updateHud(): void {
  if (!game) return
  const score = hudNode('hud-score')
  score.setAttribute('role', 'status')
  // number-only pill: the readout grows naturally and the HUD grid's spare
  // space absorbs the growth
  hudNode('hud-score-num').textContent = `${game.score}/${TOTAL_CELLS}`
  if (game.timeLeft !== null && game.timeGranted !== null) {
    view?.setTimerFill(game.timeLeft / game.timeGranted)
  }
  const over = game.status === 'over'
  const undo = hudNode<HTMLButtonElement>('hud-undo')
  const undoLeft = game.undoLeft
  setHudQuota(undo, undoLeft)
  undo.disabled = undoLeft === 0 || over
  undo.setAttribute('aria-label', `Undo, ${undoLeft === null ? 'unlimited' : undoLeft} remaining`)
  const hint = hudNode<HTMLButtonElement>('hud-hint')
  const hintLeft = game.hintLeft
  setHudQuota(hint, hintLeft)
  hint.disabled = hintLeft === 0 || over
  hint.setAttribute('aria-label', `Hint, ${hintLeft === null ? 'unlimited' : hintLeft} remaining`)
  hudNode<HTMLButtonElement>('hud-end').textContent = over ? 'Results' : 'End'
}

function commit(rect: Rect | null): void {
  if (!game || !view || game.status !== 'playing' || rect === null) return
  const result = applySelection(game, rect)
  game = result.state
  if (result.event.type !== 'cleared') {
    playInvalid()
    announce('Not a ten')
  } else {
    playClear(result.event.count)
    announce(`Cleared ${result.event.count} apples. Score ${game.score}`)
    view.clearMarks()
    hintShowing = false
    view.setBoard(game.board)
  }
  updateHud()
  if (game.stuck) showBanner()
  if (game.status === 'over') finish()
}

function showBanner(): void {
  if (!game) return
  const banner = document.querySelector<HTMLElement>('.banner')
  if (!banner) return
  banner.replaceChildren(el('span', 'banner-text', 'No moves left'))
  // role="alert" announces on unhide — a live-region write here would double-announce
  banner.hidden = false
}

function hideBanner(): void {
  const banner = document.querySelector<HTMLElement>('.banner')
  if (banner) banner.hidden = true
}

function liveSolutionRects(): Rect[] {
  if (!game) return []
  const { board, solution } = game
  return solution.filter((rect) => {
    for (let r = rect.r1; r <= rect.r2; r++) {
      for (let c = rect.c1; c <= rect.c2; c++) {
        if (board.cells[r * board.cols + c] === null) return false
      }
    }
    return true
  })
}

function finish(): void {
  if (!game) return
  stopTimer()
  hideBanner()
  // play-time marks are stale once the game is over: the finished board renders clean
  view?.clearMarks()
  hintShowing = false
  updateHud()
  const mode = game.mode

  const payload = payloadFromGame(game, currentDigits)
  const date = new Date().toISOString().slice(0, 10)
  const next = updateBest(records, mode, {
    score: payload.score,
    cleared: payload.cleared,
    digits: payload.digits,
    date,
  })
  const isNewBest = next !== records
  records = next
  if (isNewBest) saveRecords(records)

  const overlay = document.querySelector<HTMLElement>('.overlay')
  if (!overlay) return
  overlay.replaceChildren()
  const panel = el('div', 'overlay-panel')

  const close = btn('share-btn overlay-close', '✕')
  close.setAttribute('aria-label', 'Close')
  panel.append(close)

  const perfect = game.applesCleared === TOTAL_CELLS
  panel.append(el('h2', 'overlay-title', perfect ? 'Perfect!' : 'Game over'))
  panel.append(el('p', 'overlay-score', `Score ${game.score}/${TOTAL_CELLS}`))
  if (game.seed) panel.append(el('p', 'overlay-seed', `Seed: ${game.seed}`))
  if (isNewBest && game.score > 0) panel.append(el('p', 'overlay-best', 'New best!'))

  const again = btn('overlay-again', 'Play again')
  again.prepend(againIcon())
  again.addEventListener('click', () =>
    startGame(mode, game?.seed ? { seed: game.seed } : (replayBoard ?? {})),
  )
  const fresh = btn('overlay-fresh', 'New game')
  fresh.prepend(diceIcon())
  fresh.addEventListener('click', () => startGame(mode))

  const share = btn('share-btn overlay-share')
  share.setAttribute('aria-label', 'Share result')
  share.append(shareIcon())
  share.addEventListener('click', () => shareResult(payload))

  const reveal = btn('share-btn overlay-reveal')
  reveal.setAttribute('aria-label', 'Reveal solution')
  reveal.setAttribute('aria-pressed', 'false')
  reveal.append(lightbulbIcon())
  reveal.addEventListener('click', () => {
    const on = reveal.getAttribute('aria-pressed') === 'true'
    if (on) {
      playClick()
      view?.clearMarks()
      hintShowing = false
      reveal.setAttribute('aria-pressed', 'false')
      return
    }
    view?.showReveal(liveSolutionRects())
    reveal.setAttribute('aria-pressed', 'true')
    // reveal = view board + marks: the overlay gets out of the way
    overlay.hidden = true
  })

  const menu = btn('share-btn overlay-menu')
  menu.setAttribute('aria-label', 'Menu')
  menu.append(homeIcon())
  menu.addEventListener('click', renderMenu)

  // dismissing the dialog leaves the board as it is — marks included;
  // clearing them is the Reveal toggle's job
  close.addEventListener('click', () => {
    playClick()
    overlay.hidden = true
    document.querySelector<HTMLElement>('.hud-end')?.focus()
  })

  const pair = el('div', 'overlay-pair')
  pair.append(again, fresh)
  const icons = el('div', 'overlay-icons')
  icons.append(share, reveal, menu)
  panel.append(pair, icons)
  overlay.append(panel)
  overlay.hidden = false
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

function renderResult(payload: SharePayload | null): void {
  stopTimer()
  game = null
  view?.destroy()
  view = null
  app.replaceChildren()

  const screen = el('div', 'result-screen')
  const card = el('div', 'result-card')

  if (payload === null) {
    card.append(el('h1', 'result-title', 'Fruit Box'))
    card.append(el('p', 'result-sub', 'This result link is invalid or corrupted.'))
    const menu = btn('result-menu', 'Back to menu')
    menu.addEventListener('click', () => {
      playClick()
      renderMenu()
    })
    card.append(menu)
    screen.append(card)
    app.append(screen)
    menu.focus()
    return
  }

  const modeLabel = payload.mode.charAt(0).toUpperCase() + payload.mode.slice(1)
  card.append(el('p', 'result-mode', modeLabel))
  card.append(el('p', 'result-score', `${payload.score} / ${TOTAL_CELLS}`))

  const boardHost = el('div', 'board-host')
  card.append(boardHost)
  view = new BoardView(boardHost, boardFromPayload(payload), () => {}, {
    interactive: false,
    timer: false,
  })

  const actions = el('div', 'result-actions')
  const play = btn('result-play', 'Play Fruit Box')
  play.addEventListener('click', () => {
    playClick()
    startGame(payload.mode)
  })
  const playBoard = btn('result-play-board', 'Play this board')
  playBoard.addEventListener('click', () => {
    playClick()
    const cells = Array.from({ length: TOTAL_CELLS }, (_, i) => Number(payload.digits[i]))
    const board: Board = { rows: BOARD_ROWS, cols: BOARD_COLS, cells }
    startGame(payload.mode, { board, solution: sampleSolution(board) })
  })
  const menu = btn('result-menu', 'Menu')
  menu.addEventListener('click', () => {
    playClick()
    renderMenu()
  })
  actions.append(play, playBoard, menu)
  card.append(actions)

  screen.append(card)
  app.append(screen)
  play.focus()
}

initSettings()
initBoardOrientation()

const bootPath = RESULT_PATH.exec(location.pathname)
if (bootPath) {
  renderResult(decodeShareCode(bootPath[1]))
} else {
  renderMenu()
}

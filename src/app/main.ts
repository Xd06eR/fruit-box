import './styles.css'

import {
  applySelection,
  createGame,
  endGame,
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

import { BoardView } from './boardView'
import { playClear, playClick, playInvalid } from './sound'
import { shareResultLink } from './shareLink'
import { getSettings, initSettings, updateSettings, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from './settings'
import type { Settings } from './settings'

const STORAGE_KEY = 'fruit-box.records.v1'
const TOTAL_CELLS = BOARD_ROWS * BOARD_COLS
const RESULT_PATH = /^\/r\/([A-Za-z0-9_-]+)$/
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

function toast(message: string): void {
  const note = el('div', 'toast', message)
  document.body.appendChild(note)
  window.setTimeout(() => note.remove(), 1600)
}

function shareResult(payload: SharePayload): void {
  shareResultLink(payload)
    .then(() => {
      playClick()
      toast('Link copied to clipboard')
    })
    .catch((error: unknown) => {
      console.error('share failed', error)
      toast('Share failed')
    })
}

function renderMenu(): void {
  stopTimer()
  game = null
  view?.destroy()
  view = null
  app.replaceChildren()

  const menu = el('div', 'menu')
  menu.append(el('h1', 'title', 'Fruit Box'))
  menu.append(el('p', 'tagline', 'Drag a box around apples that total exactly 10.'))

  const modes: { mode: Mode; label: string; hint: string }[] = [
    { mode: 'classic', label: 'Classic', hint: '120 seconds · 3 undo · 3 hints' },
    { mode: 'blitz', label: 'Blitz', hint: '60 seconds · +1s back per clear' },
    { mode: 'zen', label: 'Zen', hint: 'Untimed · unlimited undo & hints' },
  ]
  for (const { mode, label, hint } of modes) {
    const card = el('div', `mode-card mode-${mode}`)
    const play = btn('mode-play')
    play.append(el('span', 'mode-name', label))
    play.append(el('span', 'mode-hint', hint))
    const best = records[mode]
    play.append(
      el(
        'span',
        'mode-best',
        best ? `Best ${best.score}/${TOTAL_CELLS} · ${best.date}` : 'No record yet',
      ),
    )
    play.addEventListener('click', () => startGame(mode))
    const share = btn('mode-share', 'Share result')
    share.disabled = best === undefined
    share.addEventListener('click', (event) => {
      event.stopPropagation()
      if (best) {
        shareResult({
          mode,
          score: best.score,
          digits: best.digits,
          cleared: best.cleared,
        })
      }
    })
    card.append(play, share)
    menu.append(card)
  }

  const seedRow = el('div', 'seed-row')
  const seedInput = document.createElement('input')
  seedInput.className = 'seed-input'
  seedInput.id = 'seed-code'
  seedInput.name = 'seed-code'
  seedInput.placeholder = 'Seed code'
  seedInput.maxLength = 6
  seedInput.setAttribute('aria-label', 'Seed code')
  const seedBtn = btn('seed-play', 'Play seed')
  const playSeed = () => {
    const code = seedInput.value.trim().toUpperCase()
    if (code.length === 0) return
    playClick()
    startGame('classic', { seed: code })
  }
  seedBtn.addEventListener('click', playSeed)
  seedInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') playSeed()
  })
  seedRow.append(seedInput, seedBtn)
  menu.append(seedRow)
  menu.append(el('p', 'seed-hint', 'Play a friend\'s seed (Classic mode)'))

  const settingsBtn = btn('menu-settings', 'Settings')
  settingsBtn.addEventListener('click', () => {
    playClick()
    renderSettings()
  })
  menu.append(settingsBtn)

  app.append(menu)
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

  const choiceRow = (
    group: HTMLElement,
    name: string,
    value: string,
    label: string,
    hint: string,
    checked: boolean,
    onPick: () => void,
  ): void => {
    const row = el('label', 'settings-choice')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = name
    radio.value = value
    radio.checked = checked
    radio.addEventListener('change', () => {
      playClick()
      onPick()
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
    choiceRow(motionGroup, 'motion', value, label, hint, settings.motion === value, () =>
      updateSettings({ motion: value }),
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
  const zoomLabel = el('label', 'settings-label', 'App size') as HTMLLabelElement
  zoomLabel.htmlFor = 'zoom-range'
  zoomText.append(zoomLabel, el('span', 'settings-hint', 'Make everything bigger or smaller (50%–200%)'))
  const zoomRange = document.createElement('input')
  zoomRange.type = 'range'
  zoomRange.id = 'zoom-range'
  zoomRange.name = 'zoom'
  zoomRange.min = String(ZOOM_MIN)
  zoomRange.max = String(ZOOM_MAX)
  zoomRange.step = String(ZOOM_STEP)
  zoomRange.value = String(settings.zoom)
  const zoomValue = el('output', 'settings-zoom-value', `${settings.zoom}%`) as HTMLOutputElement
  zoomValue.htmlFor = 'zoom-range'
  zoomRange.addEventListener('input', () => {
    const zoom = Number(zoomRange.value)
    zoomValue.textContent = `${zoom}%`
    updateSettings({ zoom })
  })
  zoomRange.addEventListener('change', playClick)
  zoomRow.append(zoomText, zoomRange, zoomValue)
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

function startGame(
  mode: Mode,
  options: { seed?: string; board?: Board; solution?: Rect[] } = {},
): void {
  game = createGame({ mode, seed: options.seed, board: options.board, solution: options.solution })
  currentDigits = game.board.cells.map((cell) => String(cell)).join('')
  app.replaceChildren()

  const screen = el('div', 'game-screen')
  screen.append(renderHud(mode))
  const boardHost = el('div', 'board-host')
  screen.append(boardHost)
  const banner = el('div', 'banner')
  banner.hidden = true
  banner.setAttribute('role', 'alert')
  screen.append(banner)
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
  hud.append(el('span', 'hud-mode', mode.toUpperCase()))
  if (game?.seed) hud.append(el('span', 'hud-seed', game.seed))
  hud.append(el('span', 'hud-score', ''))
  hud.append(el('span', 'hud-time', ''))
  const actions = el('div', 'hud-actions')

  const undo = btn('hud-undo', 'Undo')
  undo.addEventListener('click', () => {
    if (!game) return
    const result = undoMove(game)
    if (result.event.type !== 'undo') return
    playClick()
    game = result.state
    view?.setBoard(game.board)
    view?.clearMarks()
    hideBanner()
    updateHud()
  })

  const hint = btn('hud-hint', 'Hint')
  hint.addEventListener('click', () => {
    if (!game || !view) return
    const { state, hint: rect } = useHint(game)
    game = state
    if (rect) {
      playClick()
      view.showHint(rect)
    }
    updateHud()
  })

  const end = btn('hud-end', 'End')
  end.addEventListener('click', () => {
    if (!game) return
    playClick()
    game = endGame(game)
    finish()
  })

  const menu = btn('hud-menu', 'Menu')
  menu.addEventListener('click', () => {
    playClick()
    renderMenu()
  })

  actions.append(undo, hint, end, menu)
  hud.append(actions)
  return hud
}

function hudNode<T extends HTMLElement = HTMLElement>(className: string): T {
  const node = document.querySelector<T>(`.${className}`)
  if (!node) throw new Error(`missing .${className} in the current screen`)
  return node
}

function announce(message: string): void {
  const live = document.querySelector('.visually-hidden')
  if (live) live.textContent = message
}

function updateHud(): void {
  if (!game) return
  const score = hudNode('hud-score')
  score.textContent = `Score ${game.score}/${TOTAL_CELLS}`
  score.setAttribute('role', 'status')
  const time = hudNode('hud-time')
  if (game.timeLeft === null) {
    time.textContent = 'Zen'
  } else {
    const seconds = Math.ceil(game.timeLeft / 1000)
    time.textContent = `${seconds}s`
    const limit = MODE_TIME_LIMIT[game.mode]
    if (limit !== undefined) view?.setTimerFill(game.timeLeft / limit)
  }
  const undo = hudNode<HTMLButtonElement>('hud-undo')
  const undoLabel = game.undoLeft === null ? 'unlimited' : String(game.undoLeft)
  undo.textContent = `Undo${game.undoLeft === null ? ' ∞' : ` (${game.undoLeft})`}`
  undo.disabled = game.undoLeft === 0
  undo.setAttribute('aria-label', `Undo, ${undoLabel} remaining`)
  const hint = hudNode<HTMLButtonElement>('hud-hint')
  const hintLabel = game.hintLeft === null ? 'unlimited' : String(game.hintLeft)
  hint.textContent = `Hint${game.hintLeft === null ? ' ∞' : ` (${game.hintLeft})`}`
  hint.disabled = game.hintLeft === 0
  hint.setAttribute('aria-label', `Hint, ${hintLabel} remaining`)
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
  announce('No moves left')
  const undo = btn('banner-undo', 'Undo')
  undo.disabled = game.undoLeft === 0
  undo.addEventListener('click', () => {
    if (!game) return
    const result = undoMove(game)
    if (result.event.type !== 'undo') return
    game = result.state
    view?.setBoard(game.board)
    view?.clearMarks()
    hideBanner()
    updateHud()
  })
  const end = btn('banner-end', 'End game')
  end.addEventListener('click', () => {
    if (!game) return
    game = endGame(game)
    finish()
  })
  banner.append(undo, end)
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
  const perfect = game.applesCleared === TOTAL_CELLS
  panel.append(el('h2', 'overlay-title', perfect ? 'Perfect!' : 'Game over'))
  panel.append(
    el('p', 'overlay-score', `Score ${game.score}/${TOTAL_CELLS} · Apples ${game.applesCleared}`),
  )
  if (game.seed) panel.append(el('p', 'overlay-seed', `Seed: ${game.seed}`))
  if (isNewBest && game.score > 0) panel.append(el('p', 'overlay-best', 'New best!'))

  const share = btn('overlay-share', 'Share result')
  share.addEventListener('click', () => shareResult(payload))

  const reveal = btn('overlay-reveal', 'Reveal solution')
  reveal.addEventListener('click', () => {
    view?.showReveal(liveSolutionRects())
    reveal.disabled = true
  })

  const again = btn('overlay-again', 'Play again')
  again.addEventListener('click', () => startGame(mode))

  const menu = btn('overlay-menu', 'Menu')
  menu.addEventListener('click', renderMenu)

  panel.append(share, reveal, again, menu)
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

const bootPath = RESULT_PATH.exec(location.pathname)
if (bootPath) {
  renderResult(decodeShareCode(bootPath[1]))
} else {
  renderMenu()
}

import { findValidBoxes, findValidRectangles, isValidClear } from './board'
import { generateBoard } from './boardGenerator'
import type { Board, Mode, Rect } from './types'

interface ModeConfig {
  timeLimitMs: number | null
  quota: number | null
  refundMs: number
}

const MODE_CONFIG: Record<Mode, ModeConfig> = {
  classic: { timeLimitMs: 120_000, quota: 3, refundMs: 0 },
  zen: { timeLimitMs: null, quota: null, refundMs: 0 },
  blitz: { timeLimitMs: 60_000, quota: 3, refundMs: 1_000 },
}

export interface Move {
  rect: Rect
  cells: { index: number; digit: number }[]
}

export interface GameState {
  mode: Mode
  board: Board
  seed: string | null
  score: number
  applesCleared: number
  timeLeft: number | null
  // total milliseconds ever granted this game (limit + refunds): the timer track's scale
  timeGranted: number | null
  status: 'playing' | 'over'
  stuck: boolean
  undoLeft: number | null
  hintLeft: number | null
  // the last hint requested this game; the board shows it only while it is
  // still a valid clear, which the app derives from the board
  hint: Rect | null
  undos: Move[]
}

export type GameEvent =
  | { type: 'cleared'; count: number }
  | { type: 'invalid' }
  | { type: 'undo'; restored: number }
  | { type: 'undo-unavailable' }

export interface CreateGameOptions {
  mode: Mode
  seed?: string
  board?: Board
}

export function createGame(options: CreateGameOptions): GameState {
  const config = MODE_CONFIG[options.mode]
  const base = {
    mode: options.mode,
    score: 0,
    applesCleared: 0,
    timeLeft: config.timeLimitMs,
    timeGranted: config.timeLimitMs,
    undoLeft: config.quota,
    hintLeft: config.quota,
    hint: null,
    undos: [],
  }
  // the verdict a clear would reach, taken once up front: a board passed in
  // can open finished or stuck
  if (options.board !== undefined) {
    return { ...base, board: options.board, seed: null, ...boardVerdict(options.board) }
  }
  const seed = options.seed ?? randomSeed()
  const board = generateBoard(seed)
  return { ...base, board, seed, ...boardVerdict(board) }
}

// short shareable seed codes; the alphabet skips 0/O and 1/I/L lookalikes
const SEED_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function normalizeSeedCode(input: string): string {
  let out = ''
  for (const ch of input.toUpperCase()) {
    if (SEED_ALPHABET.includes(ch)) out += ch
  }
  return out
}

function randomSeed(): string {
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)]
  }
  return code
}

function hasLiveCells(board: Board): boolean {
  return board.cells.some((cell) => cell !== null)
}

// the verdict on a board: once no valid rectangle remains, the game is over
// when no apple is left and stuck while apples remain
function boardVerdict(board: Board): { status: GameState['status']; stuck: boolean } {
  const noMovesLeft = findValidRectangles(board).length === 0
  return {
    status: noMovesLeft && !hasLiveCells(board) ? 'over' : 'playing',
    stuck: noMovesLeft && hasLiveCells(board),
  }
}

function applySelection(state: GameState, rect: Rect): { state: GameState; event: GameEvent } {
  if (state.status !== 'playing' || !isValidClear(state.board, rect)) {
    return { state, event: { type: 'invalid' } }
  }
  const { rows, cols, cells } = state.board
  const nextCells = cells.slice()
  const captured: Move['cells'] = []
  for (let r = rect.r1; r <= rect.r2; r++) {
    for (let c = rect.c1; c <= rect.c2; c++) {
      const index = r * cols + c
      const digit = nextCells[index]
      if (digit !== null) {
        captured.push({ index, digit })
        nextCells[index] = null
      }
    }
  }
  const board: Board = { rows, cols, cells: nextCells }
  const cleared = captured.length
  const config = MODE_CONFIG[state.mode]
  return {
    state: {
      ...state,
      board,
      score: state.score + cleared,
      applesCleared: state.applesCleared + cleared,
      timeLeft:
        state.timeLeft === null ? null : state.timeLeft + config.refundMs,
      timeGranted:
        state.timeGranted === null ? null : state.timeGranted + config.refundMs,
      ...boardVerdict(board),
      undos: [...state.undos, { rect, cells: captured }],
    },
    event: { type: 'cleared', count: cleared },
  }
}

function undoMove(state: GameState): { state: GameState; event: GameEvent } {
  if (!canUndo(state)) {
    return { state, event: { type: 'undo-unavailable' } }
  }
  const move = state.undos[state.undos.length - 1]
  const cells = state.board.cells.slice()
  for (const { index, digit } of move.cells) {
    cells[index] = digit
  }
  return {
    state: {
      ...state,
      board: { ...state.board, cells },
      score: state.score - move.cells.length,
      applesCleared: state.applesCleared - move.cells.length,
      undoLeft: state.undoLeft === null ? null : state.undoLeft - 1,
      stuck: false,
      undos: state.undos.slice(0, -1),
    },
    event: { type: 'undo', restored: move.cells.length },
  }
}

// A HUD tool is available exactly when its press can give something: its
// button disables while it is not, and the tool's own press refuses there
export function canUndo(state: GameState): boolean {
  return state.status === 'playing' && state.undos.length > 0 && state.undoLeft !== 0
}

// the hint on the board: the requested hint, for as long as it is still a valid clear
export function hintOnBoard(state: GameState): Rect | null {
  return state.hint !== null && isValidClear(state.board, state.hint) ? state.hint : null
}

// one hint at a time: while a hint is on the board the press gives nothing
export function canHint(state: GameState): boolean {
  return (
    state.status === 'playing' && state.hintLeft !== 0 && !state.stuck && hintOnBoard(state) === null
  )
}

function useHint(state: GameState): { state: GameState; hint: Rect | null } {
  // no empty-list guard is needed past this refusal: a playing board with no
  // box carries the stuck flag, and one with no apple is over
  if (!canHint(state)) {
    return { state, hint: null }
  }
  const candidates = findValidBoxes(state.board)
  const applesIn = (rect: Rect): number => {
    let apples = 0
    for (let r = rect.r1; r <= rect.r2; r++) {
      for (let c = rect.c1; c <= rect.c2; c++) {
        if (state.board.cells[r * state.board.cols + c] !== null) apples += 1
      }
    }
    return apples
  }
  // a point per apple, so the pick holds the most live apples. Ties go to the
  // top-most box, then the left-most, then the one whose bottom edge is
  // higher, then the one whose right edge is further left: a total order, so
  // the pick never depends on the order the boxes are listed in. Box area is
  // no measure here: its empty cells score nothing
  const best = candidates.reduce((best, rect) => {
    const apples = applesIn(rect)
    const bestApples = applesIn(best)
    if (apples !== bestApples) return apples > bestApples ? rect : best
    if (rect.r1 !== best.r1) return rect.r1 < best.r1 ? rect : best
    if (rect.c1 !== best.c1) return rect.c1 < best.c1 ? rect : best
    if (rect.r2 !== best.r2) return rect.r2 < best.r2 ? rect : best
    return rect.c2 < best.c2 ? rect : best
  })
  return {
    state: {
      ...state,
      hint: best,
      hintLeft: state.hintLeft === null ? null : state.hintLeft - 1,
    },
    hint: best,
  }
}

function tick(state: GameState, elapsedMs: number): GameState {
  if (state.status !== 'playing' || state.timeLeft === null) {
    return state
  }
  const timeLeft = Math.max(0, state.timeLeft - elapsedMs)
  return { ...state, timeLeft, status: timeLeft === 0 ? 'over' : 'playing' }
}

function endGame(state: GameState): GameState {
  return state.status === 'over' ? state : { ...state, status: 'over' }
}

export { applySelection, endGame, tick, undoMove, useHint }

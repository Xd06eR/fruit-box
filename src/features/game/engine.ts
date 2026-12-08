import { findValidRectangles, generateBoard, isValidClear } from './board'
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
  solution: Rect[]
  seed: string | null
  score: number
  applesCleared: number
  timeLeft: number | null
  // total seconds ever granted this game (limit + refunds): the timer track's scale
  timeGranted: number | null
  status: 'playing' | 'over'
  stuck: boolean
  undoLeft: number | null
  hintLeft: number | null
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
  solution?: Rect[]
}

export function createGame(options: CreateGameOptions): GameState {
  const config = MODE_CONFIG[options.mode]
  const base = {
    mode: options.mode,
    score: 0,
    applesCleared: 0,
    timeLeft: config.timeLimitMs,
    timeGranted: config.timeLimitMs,
    status: 'playing' as const,
    stuck: false,
    undoLeft: config.quota,
    hintLeft: config.quota,
    undos: [],
  }
  if (options.board !== undefined) {
    return { ...base, board: options.board, solution: options.solution ?? [], seed: null }
  }
  const seed = options.seed ?? randomSeed()
  const generated = generateBoard(seed)
  return { ...base, board: generated.board, solution: generated.solution, seed }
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
      if (nextCells[index] !== null) {
        captured.push({ index, digit: nextCells[index]! })
        nextCells[index] = null
      }
    }
  }
  const board: Board = { rows, cols, cells: nextCells }
  const noMovesLeft = findValidRectangles(board).length === 0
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
      status: noMovesLeft && !hasLiveCells(board) ? 'over' : 'playing',
      stuck: noMovesLeft && hasLiveCells(board),
      undos: [...state.undos, { rect, cells: captured }],
    },
    event: { type: 'cleared', count: cleared },
  }
}

function undoMove(state: GameState): { state: GameState; event: GameEvent } {
  if (state.status !== 'playing' || state.undoLeft === 0 || state.undos.length === 0) {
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

function useHint(state: GameState): { state: GameState; hint: Rect | null } {
  if (state.hintLeft === 0) {
    return { state, hint: null }
  }
  const candidates = findValidRectangles(state.board)
  if (candidates.length === 0) {
    return { state, hint: null }
  }
  let best = candidates[0]
  for (const rect of candidates) {
    const area = (rect.r2 - rect.r1 + 1) * (rect.c2 - rect.c1 + 1)
    const bestArea = (best.r2 - best.r1 + 1) * (best.c2 - best.c1 + 1)
    if (area > bestArea) best = rect
  }
  return {
    state: {
      ...state,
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

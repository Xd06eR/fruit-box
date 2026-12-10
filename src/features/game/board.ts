import type { Board, Rect } from './types'
import { hashSeed, mulberry32 } from './prng'

export const BOARD_ROWS = 10
export const BOARD_COLS = 17

// the official's difficulty comes from randomness itself: uniform digits make
// adjacent sum-10 pairs naturally sparse while dozens of valid rectangles exist
// board-wide. The floor is insurance against the rare near-dead draw.
const MIN_SOLUTIONS = 10

export function generateBoard(seed: string): Board {
  const rng = mulberry32(hashSeed(seed))
  let board: Board = { rows: BOARD_ROWS, cols: BOARD_COLS, cells: [] }
  let all: Rect[] = []
  for (let attempt = 0; attempt < 100; attempt++) {
    const cells = new Array<number>(BOARD_ROWS * BOARD_COLS)
    for (let i = 0; i < cells.length; i++) {
      cells[i] = 1 + Math.floor(rng() * 9)
    }
    board = { rows: BOARD_ROWS, cols: BOARD_COLS, cells }
    all = findValidRectangles(board)
    if (all.length >= MIN_SOLUTIONS) break
  }
  return board
}

interface PrefixTables {
  sumPrefix: number[]
  livePrefix: number[]
}

function buildPrefixTables(board: Board): PrefixTables {
  const { rows, cols, cells } = board
  const sumPrefix = new Array<number>((rows + 1) * (cols + 1)).fill(0)
  const livePrefix = new Array<number>((rows + 1) * (cols + 1)).fill(0)
  const at = (r: number, c: number) => r * (cols + 1) + c
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const value = cells[r * cols + c]
      const sum = value ?? 0
      const live = value === null ? 0 : 1
      sumPrefix[at(r + 1, c + 1)] =
        sum + sumPrefix[at(r, c + 1)] + sumPrefix[at(r + 1, c)] - sumPrefix[at(r, c)]
      livePrefix[at(r + 1, c + 1)] =
        live + livePrefix[at(r, c + 1)] + livePrefix[at(r + 1, c)] - livePrefix[at(r, c)]
    }
  }
  return { sumPrefix, livePrefix }
}

function rectAggregate(board: Board, rect: Rect): { sum: number; live: number } {
  const { cols } = board
  const { sumPrefix, livePrefix } = buildPrefixTables(board)
  const at = (r: number, c: number) => r * (cols + 1) + c
  const { r1, c1, r2, c2 } = rect
  const inclusive = (p: number[]) =>
    p[at(r2 + 1, c2 + 1)] - p[at(r1, c2 + 1)] - p[at(r2 + 1, c1)] + p[at(r1, c1)]
  return { sum: inclusive(sumPrefix), live: inclusive(livePrefix) }
}

export function findValidRectangles(board: Board): Rect[] {
  const { rows, cols } = board
  const { sumPrefix, livePrefix } = buildPrefixTables(board)
  const at = (r: number, c: number) => r * (cols + 1) + c
  const rects: Rect[] = []
  for (let r1 = 0; r1 < rows; r1++) {
    for (let r2 = r1; r2 < rows; r2++) {
      for (let c1 = 0; c1 < cols; c1++) {
        for (let c2 = c1; c2 < cols; c2++) {
          const sum =
            sumPrefix[at(r2 + 1, c2 + 1)] -
            sumPrefix[at(r1, c2 + 1)] -
            sumPrefix[at(r2 + 1, c1)] +
            sumPrefix[at(r1, c1)]
          if (sum !== 10) continue
          const live =
            livePrefix[at(r2 + 1, c2 + 1)] -
            livePrefix[at(r1, c2 + 1)] -
            livePrefix[at(r2 + 1, c1)] +
            livePrefix[at(r1, c1)]
          if (live < 2) continue
          rects.push({ r1, c1, r2, c2 })
        }
      }
    }
  }
  return rects
}

// a valid rectangle's box as the player sees it: hugged to its apples, since
// gap cells add nothing to the sum or the live count
function hugged(board: Board, rect: Rect): Rect {
  let top = rect.r2
  let bottom = rect.r1
  let left = rect.c2
  let right = rect.c1
  for (let r = rect.r1; r <= rect.r2; r++) {
    for (let c = rect.c1; c <= rect.c2; c++) {
      if (board.cells[r * board.cols + c] === null) continue
      if (r < top) top = r
      if (r > bottom) bottom = r
      if (c < left) left = c
      if (c > right) right = c
    }
  }
  return { r1: top, c1: left, r2: bottom, c2: right }
}

// the board's valid boxes: every valid rectangle hugged to its apples, and
// each set of apples listed once. The Hint picks from these and Reveal draws
// them all
export function findValidBoxes(board: Board): Rect[] {
  const boxes: Rect[] = []
  const seen = new Set<string>()
  for (const rect of findValidRectangles(board)) {
    const box = hugged(board, rect)
    const key = `${box.r1},${box.c1},${box.r2},${box.c2}`
    if (seen.has(key)) continue
    seen.add(key)
    boxes.push(box)
  }
  return boxes
}

export function isValidClear(board: Board, rect: Rect): boolean {
  const { sum, live } = rectAggregate(board, rect)
  return sum === 10 && live >= 2
}

export function isStuck(board: Board): boolean {
  return findValidRectangles(board).length === 0
}

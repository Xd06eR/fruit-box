import { describe, expect, it } from 'vitest'

import {
  BOARD_COLS,
  BOARD_ROWS,
  findValidBoxes,
  generateBoard,
  isValidClear,
} from '@/features/game'
import type { Board, Rect } from '@/features/game'

function clearBox(cells: (number | null)[], box: Rect): (number | null)[] {
  const next = cells.slice()
  for (let r = box.r1; r <= box.r2; r++) {
    for (let c = box.c1; c <= box.c2; c++) next[r * BOARD_COLS + c] = null
  }
  return next
}

// bounded backtracking search over public valid boxes: proves a board can be
// cleared to 170/170 without access to any generator-internal witness. The
// pair-chain generator intentionally punishes greedy adjacent-pair play, so no
// fast heuristic solves every seed; full-clear assertions run on pinned
// reference seeds chosen to exercise every construction branch (re-pin if the
// pair-chain parameters intentionally change).
function findFullClear(board: Board, maxNodes: number): Rect[] | null {
  const dead = new Set<string>()
  let nodes = 0
  const keyOf = (cells: (number | null)[]) =>
    cells.map((c) => (c === null ? '.' : String(c))).join('')

  function dfs(cells: (number | null)[]): Rect[] | null {
    if (cells.every((c) => c === null)) return []
    const key = keyOf(cells)
    if (dead.has(key) || ++nodes > maxNodes) return null
    const liveIn = (box: Rect): number => {
      let live = 0
      for (let r = box.r1; r <= box.r2; r++) {
        for (let c = box.c1; c <= box.c2; c++) {
          if (cells[r * board.cols + c] !== null) live++
        }
      }
      return live
    }
    const boxes = findValidBoxes({ rows: board.rows, cols: board.cols, cells })
      .map((box) => ({ box, live: liveIn(box), area: (box.r2 - box.r1 + 1) * (box.c2 - box.c1 + 1) }))
      .sort((a, b) => a.live - b.live || a.area - b.area || a.box.r1 - b.box.r1 || a.box.c1 - b.box.c1)
      .map((entry) => entry.box)
    if (boxes.length === 0) {
      dead.add(key)
      return null
    }
    for (const box of boxes) {
      const rest = dfs(clearBox(cells, box))
      if (rest !== null) return [box, ...rest]
    }
    dead.add(key)
    return null
  }

  return dfs(board.cells)
}

// a strategy-free player who sweeps from the top-left and takes the first valid box
function topToBottomCleared(board: Board): number {
  let cells = board.cells.slice()
  for (let pass = 0; pass < 200; pass++) {
    const boxes = findValidBoxes({ rows: board.rows, cols: board.cols, cells }).sort(
      (a, b) =>
        a.r1 - b.r1 ||
        a.c1 - b.c1 ||
        (a.r2 - a.r1 + 1) * (a.c2 - a.c1 + 1) - (b.r2 - b.r1 + 1) * (b.c2 - b.c1 + 1),
    )
    if (boxes.length === 0) break
    cells = clearBox(cells, boxes[0])
  }
  return cells.filter((c) => c === null).length
}

function liveIn(board: Board, box: Rect): number {
  let live = 0
  for (let r = box.r1; r <= box.r2; r++) {
    for (let c = box.c1; c <= box.c2; c++) {
      if (board.cells[r * board.cols + c] !== null) live++
    }
  }
  return live
}

// one canonical opening box per 3x3 macro-zone, so multi-path checks sample the
// whole board rather than only the top-left corner
function zoneRepresentativeBoxes(board: Board): Rect[] {
  const byZone = new Map<number, Rect>()
  for (const box of findValidBoxes(board)) {
    const zr = Math.min(2, Math.floor((((box.r1 + box.r2) / 2) / board.rows) * 3))
    const zc = Math.min(2, Math.floor((((box.c1 + box.c2) / 2) / board.cols) * 3))
    const zone = zr * 3 + zc
    const current = byZone.get(zone)
    const area = (box.r2 - box.r1 + 1) * (box.c2 - box.c1 + 1)
    const currentArea = current
      ? (current.r2 - current.r1 + 1) * (current.c2 - current.c1 + 1)
      : Infinity
    if (
      current === undefined ||
      liveIn(board, box) < liveIn(board, current) ||
      (liveIn(board, box) === liveIn(board, current) && area < currentArea)
    ) {
      byZone.set(zone, box)
    }
  }
  return [...byZone.values()]
}

// reference seeds verified against boardGenerator.ts's returned attempt to cover
// complementary pairs, 3-4 apple sets, 5/7/8-apple bridged windows (prod-5, cov-35,
// prod-18), and long-span nearest-neighbor fallback beyond maxSpan 6 (ls-40,
// Chebyshev span 8 on the returned attempt)
const REFERENCE_SEEDS = ['floor-check', 'dist-check-2', 'prod-5', 'prod-18', 'ls-40', 'cov-35']

describe('generateBoard', () => {
  it('produces a 17x10 board of digits 1-9 with no gaps', () => {
    const board = generateBoard('test-seed')
    expect(board.rows).toBe(BOARD_ROWS)
    expect(board.cols).toBe(BOARD_COLS)
    expect(board.cells).toHaveLength(BOARD_ROWS * BOARD_COLS)
    for (const cell of board.cells) {
      expect(cell).toBeGreaterThanOrEqual(1)
      expect(cell).toBeLessThanOrEqual(9)
    }
  })

  it('is deterministic for the same seed and varies across seeds', () => {
    const a = generateBoard('seed-a')
    const b = generateBoard('seed-a')
    const c = generateBoard('seed-b')
    expect(a.cells).toEqual(b.cells)
    expect(a.cells).not.toEqual(c.cells)
  })

  it.each(REFERENCE_SEEDS)(
    'guarantees a full clear under the public clear rules for seed %s',
    (seed) => {
      const board = generateBoard(seed)
      const total = board.cells.reduce<number>((a, b) => a + (b ?? 0), 0)
      expect(total % 10).toBe(0)
      const path = findFullClear(board, 12_000)
      expect(path).not.toBeNull()
      let cells = board.cells
      for (const rect of path ?? []) {
        expect(isValidClear({ rows: board.rows, cols: board.cols, cells }, rect)).toBe(true)
        cells = clearBox(cells, rect)
      }
      expect(cells.every((c) => c === null)).toBe(true)
    },
  )

  it.each(['floor-check', 'prod-5', 'prod-18', 'ls-40'])(
    'keeps multiple full-clear paths open across the board zones for seed %s',
    (seed) => {
      const board = generateBoard(seed)
      const representatives = zoneRepresentativeBoxes(board)
      expect(representatives.length).toBe(9)
      const stillSolvable = representatives.filter((box) => {
        const after = clearBox(board.cells, box)
        return findFullClear({ ...board, cells: after }, 5_000) !== null
      })
      expect(stillSolvable.length).toBeGreaterThanOrEqual(4)
    },
  )

  // variety smoke check: organic 5+ apple opening boxes appear across the reference
  // seeds (natural 5+ boxes also occur in uniform random, so this is not a tryMulti guard)
  it('surfaces organic 5+ apple sets among opening valid boxes', () => {
    const largestOpeningBox = Math.max(
      ...REFERENCE_SEEDS.flatMap((seed) => {
        const board = generateBoard(seed)
        return findValidBoxes(board).map((box) => liveIn(board, box))
      }),
    )
    expect(largestOpeningBox).toBeGreaterThanOrEqual(5)
  })
})

describe('generateBoard texture and pacing', () => {
  it.each(['dist-check', 'dist-check-2', 'dist-check-3'])(
    'keeps a near-official 1-9 digit texture and multiple-of-10 sum for seed %s',
    (seed) => {
      const board = generateBoard(seed)
      const digits = board.cells.filter((c): c is number => c !== null)
      const counts = Array.from({ length: 10 }, (_, d) => digits.filter((v) => v === d).length)
      const mean = digits.reduce((a, b) => a + b, 0) / digits.length
      expect(digits.reduce((a, b) => a + b, 0) % 10).toBe(0)
      expect(mean).toBeGreaterThanOrEqual(4.6)
      expect(mean).toBeLessThanOrEqual(5.2)
      for (let d = 1; d <= 9; d++) {
        expect(counts[d]).toBeGreaterThanOrEqual(1)
        expect(counts[d]).toBeLessThanOrEqual(45)
      }
    },
  )

  it.each(['dist-check', 'dist-check-2', 'dist-check-3'])(
    'spreads opening moves and defeats blind top-to-bottom scanning for seed %s',
    (seed) => {
      const board = generateBoard(seed)
      const boxes = findValidBoxes(board)
      const adjacentPairs = boxes.filter(
        (b) => (b.r1 === b.r2 && b.c2 === b.c1 + 1) || (b.c1 === b.c2 && b.r2 === b.r1 + 1),
      )
      expect(boxes.length).toBeGreaterThanOrEqual(36)
      expect(boxes.length).toBeLessThanOrEqual(75)
      expect(adjacentPairs.length).toBeGreaterThanOrEqual(18)
      expect(adjacentPairs.length).toBeLessThanOrEqual(48)
      expect(topToBottomCleared(board)).toBeLessThan(BOARD_ROWS * BOARD_COLS)
    },
  )

  // generous smoke ceiling against algorithmic blowups, not a micro-benchmark
  it('generates boards synchronously without algorithmic blowup', () => {
    const start = performance.now()
    for (let i = 0; i < 10; i++) generateBoard(`budget-${i}`)
    expect(performance.now() - start).toBeLessThan(5_000)
  })
})

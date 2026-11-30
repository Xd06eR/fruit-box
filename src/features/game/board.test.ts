import { describe, expect, it } from 'vitest'

import { findValidRectangles, generateBoard, isValidClear, isStuck } from '@/features/game'
import type { Board } from '@/features/game'

function makeBoard(rows: number, cols: number, cells: (number | null)[]): Board {
  return { rows, cols, cells }
}

describe('findValidRectangles', () => {
  it('returns only rectangles whose live cells sum to exactly 10', () => {
    // [1, 9; 2, 3]: row 0 sums to 10, nothing else does
    const board = makeBoard(2, 2, [1, 9, 2, 3])
    expect(findValidRectangles(board)).toEqual([{ r1: 0, c1: 0, r2: 0, c2: 1 }])
  })

  it('ignores cleared cells for the sum but still encloses them', () => {
    // [1, null, null, 9]: the gap cells count as 0, the whole row is valid
    const gapped = makeBoard(1, 4, [1, null, null, 9])
    expect(findValidRectangles(gapped)).toEqual([{ r1: 0, c1: 0, r2: 0, c2: 3 }])
  })

  it('requires at least 2 live cells', () => {
    // a single live 9 surrounded by cleared cells can never reach 10
    const solo = makeBoard(1, 4, [null, null, 9, null])
    expect(findValidRectangles(solo)).toEqual([])
  })
})

describe('isValidClear', () => {
  it('accepts a rectangle summing to 10 and rejects any other sum', () => {
    const board = makeBoard(2, 2, [1, 9, 2, 3])
    expect(isValidClear(board, { r1: 0, c1: 0, r2: 0, c2: 1 })).toBe(true)
    expect(isValidClear(board, { r1: 0, c1: 0, r2: 1, c2: 1 })).toBe(false)
    expect(isValidClear(board, { r1: 1, c1: 0, r2: 1, c2: 1 })).toBe(false)
  })

  // a rect with r1 > 0 and c1 > 0 exercises the prefix-sum corner correction
  it('accepts an offset rectangle summing to 10', () => {
    const board = makeBoard(3, 2, [1, 2, 3, 9, 4, 1])
    expect(isValidClear(board, { r1: 1, c1: 1, r2: 2, c2: 1 })).toBe(true)
    expect(isValidClear(board, { r1: 1, c1: 0, r2: 2, c2: 1 })).toBe(false)
  })
})

describe('isStuck', () => {
  it('is true when no valid rectangle exists and false otherwise', () => {
    expect(isStuck(makeBoard(1, 4, [null, null, 9, null]))).toBe(true)
    expect(isStuck(makeBoard(2, 2, [1, 9, 2, 3]))).toBe(false)
  })
})

describe('generateBoard', () => {
  it('produces a 17x10 board of digits 1-9 with no gaps', () => {
    const { board } = generateBoard('test-seed')
    expect(board.rows).toBe(10)
    expect(board.cols).toBe(17)
    expect(board.cells).toHaveLength(170)
    for (const cell of board.cells) {
      expect(cell).toBeGreaterThanOrEqual(1)
      expect(cell).toBeLessThanOrEqual(9)
    }
  })

  it('is deterministic for the same seed and varies across seeds', () => {
    const a = generateBoard('seed-a')
    const b = generateBoard('seed-a')
    const c = generateBoard('seed-b')
    expect(a.board.cells).toEqual(b.board.cells)
    expect(a.solution).toEqual(b.solution)
    expect(a.board.cells).not.toEqual(c.board.cells)
  })

  it('returns a solution of non-overlapping valid sum-10 rectangles for the reveal', () => {
    const { board, solution } = generateBoard('solvability')
    const covered = new Array<number>(170).fill(0)
    expect(solution.length).toBeGreaterThan(0)
    for (const rect of solution) {
      expect(isValidClear(board, rect)).toBe(true)
      for (let r = rect.r1; r <= rect.r2; r++) {
        for (let c = rect.c1; c <= rect.c2; c++) {
          covered[r * 17 + c] += 1
        }
      }
    }
    expect(covered.every((n) => n <= 1)).toBe(true)
  })

  it('meets the solvability floor of 10 valid rectangles', () => {
    const { board } = generateBoard('floor-check')
    expect(findValidRectangles(board).length).toBeGreaterThanOrEqual(10)
  })
})

describe('generateBoard digit distribution', () => {
  it.each(['dist-check', 'dist-check-2', 'dist-check-3'])(
    'is uniform random 1-9 for seed %s, matching the official board texture',
    (seed) => {
      const { board } = generateBoard(seed)
      const digits = board.cells.filter((c): c is number => c !== null)
      const ones = digits.filter((d) => d === 1).length
      const mean = digits.reduce((a, b) => a + b, 0) / digits.length
      expect(ones).toBeGreaterThan(3)
      expect(ones).toBeLessThan(35)
      expect(mean).toBeGreaterThan(4.3)
      expect(mean).toBeLessThan(5.7)
    },
  )
})

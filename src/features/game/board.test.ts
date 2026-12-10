import { describe, expect, it } from 'vitest'

import { findValidBoxes, findValidRectangles, generateBoard, isValidClear, isStuck } from '@/features/game'
import type { Board, Rect } from '@/features/game'

function makeBoard(rows: number, cols: number, cells: (number | null)[]): Board {
  return { rows, cols, cells }
}

// a box list's order is not part of its contract: compare by position
function byPosition(boxes: Rect[]): Rect[] {
  return [...boxes].sort((a, b) => a.r1 - b.r1 || a.c1 - b.c1 || a.r2 - b.r2 || a.c2 - b.c2)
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

describe('findValidBoxes', () => {
  it('hugs each box to its apples and lists a set of apples once', () => {
    // [1, null, null, 9, null]: two rectangles differ only in an empty right
    // edge; both are the pair 1+9, and the gap between the apples stays inside
    const board = makeBoard(1, 5, [1, null, null, 9, null])
    expect(findValidBoxes(board)).toEqual([{ r1: 0, c1: 0, r2: 0, c2: 3 }])
  })

  it('keeps every distinct set of apples, overlapping ones included', () => {
    // [9, 1, 9]: 9+1 at columns 0-1 and 1+9 at columns 1-2 share the middle apple
    const board = makeBoard(1, 3, [9, 1, 9])
    expect(findValidBoxes(board)).toEqual([
      { r1: 0, c1: 0, r2: 0, c2: 1 },
      { r1: 0, c1: 1, r2: 0, c2: 2 },
    ])
  })

  it('trims empty edge rows and columns on a two-dimensional board', () => {
    // the empty top row and left column reach into every rectangle's edges;
    // the top pair spans an interior gap and meets the vertical pair at the 1
    const board = makeBoard(3, 4, [null, null, null, null, null, 1, null, 9, null, 9, 5, 5])
    expect(byPosition(findValidBoxes(board))).toEqual(
      byPosition([
        { r1: 1, c1: 1, r2: 1, c2: 3 },
        { r1: 1, c1: 1, r2: 2, c2: 1 },
        { r1: 2, c1: 2, r2: 2, c2: 3 },
      ]),
    )
  })

  it('returns nothing on a stuck board', () => {
    expect(findValidBoxes(makeBoard(1, 4, [null, null, 9, null]))).toEqual([])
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
    const board = generateBoard('test-seed')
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
    expect(a.cells).toEqual(b.cells)
    expect(a.cells).not.toEqual(c.cells)
  })

  it('meets the solvability floor of 10 valid rectangles', () => {
    const board = generateBoard('floor-check')
    expect(findValidRectangles(board).length).toBeGreaterThanOrEqual(10)
  })
})

describe('generateBoard digit distribution', () => {
  it.each(['dist-check', 'dist-check-2', 'dist-check-3'])(
    'is uniform random 1-9 for seed %s, matching the official board texture',
    (seed) => {
      const board = generateBoard(seed)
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

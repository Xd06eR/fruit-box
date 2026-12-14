import { describe, expect, it } from 'vitest'

import { applySelection, createGame, findValidRectangles } from '@/features/game'
import type { Board } from '@/features/game'

import { boardFromPayload, payloadFromGame } from './sharePayload'

const BOARD: Board = { rows: 2, cols: 2, cells: [1, 9, 2, 3] }
const OPENING_DIGITS = '1923'
const DIGITS_170 = '4831'.repeat(42) + '12'

describe('payloadFromGame', () => {
  it('captures the opening digits and the live cleared bitmap', () => {
    const game = createGame({ mode: 'blitz', board: BOARD })
    const played = applySelection(game, { r1: 0, c1: 0, r2: 0, c2: 1 }).state
    expect(payloadFromGame(played, OPENING_DIGITS)).toEqual({
      mode: 'blitz',
      score: 2,
      digits: OPENING_DIGITS,
      cleared: [true, true, false, false],
    })
  })

  it('attaches elapsed timeTenths on a timed Classic full clear', () => {
    const base = createGame({ mode: 'classic' })
    const cleared = {
      ...base,
      score: 170,
      applesCleared: 170,
      board: { rows: 10, cols: 17, cells: Array.from({ length: 170 }, () => null) },
      timeLeft: 72_680,
      timeGranted: 120_000,
    }
    expect(payloadFromGame(cleared, DIGITS_170).timeTenths).toBe(473)
  })

  it('attaches refund-net timeTenths on a timed Blitz full clear', () => {
    const base = createGame({ mode: 'blitz' })
    const cleared = {
      ...base,
      score: 170,
      applesCleared: 170,
      board: { rows: 10, cols: 17, cells: Array.from({ length: 170 }, () => null) },
      timeLeft: 13_750,
      timeGranted: 61_000,
    }
    expect(payloadFromGame(cleared, DIGITS_170).timeTenths).toBe(472)
  })

  it('omits timeTenths on an untimed Zen full clear and on a timed non-perfect ending', () => {
    const zen = createGame({ mode: 'zen' })
    const zenCleared = {
      ...zen,
      score: 170,
      applesCleared: 170,
      board: { rows: 10, cols: 17, cells: Array.from({ length: 170 }, () => null) },
    }
    expect('timeTenths' in payloadFromGame(zenCleared, DIGITS_170)).toBe(false)

    const classic = createGame({ mode: 'classic' })
    const partial = {
      ...classic,
      score: 169,
      applesCleared: 169,
      board: { rows: 10, cols: 17, cells: [5, ...Array.from({ length: 169 }, () => null)] },
      timeLeft: 0,
      timeGranted: 120_000,
    }
    expect('timeTenths' in payloadFromGame(partial, DIGITS_170)).toBe(false)
  })
})

describe('boardFromPayload', () => {
  it('rebuilds the shared board with cleared cells as gaps', () => {
    const game = createGame({ mode: 'classic', board: BOARD })
    const played = applySelection(game, { r1: 0, c1: 0, r2: 0, c2: 1 }).state
    const payload = payloadFromGame(played, OPENING_DIGITS)
    // 170-cell wire shape: pad the tiny fixture's semantics onto a real payload
    const wire = {
      ...payload,
      digits: OPENING_DIGITS.padEnd(170, '5'),
      cleared: [...payload.cleared, ...Array.from({ length: 166 }, () => false)],
    }
    const board = boardFromPayload(wire)
    expect(board.rows).toBe(10)
    expect(board.cols).toBe(17)
    expect(board.cells.slice(0, 4)).toEqual([null, null, 2, 3])
    expect(board.cells.slice(4).every((cell) => cell === 5)).toBe(true)
  })

  it.each([undefined, 473])(
    'redraws the full opening board for a perfect payload (timeTenths %s) so the result card never shows an empty cloth',
    (timeTenths) => {
      const perfect = {
        mode: 'classic' as const,
        score: 170,
        digits: DIGITS_170,
        cleared: Array.from({ length: 170 }, () => true),
        ...(timeTenths !== undefined ? { timeTenths } : {}),
      }
      const board = boardFromPayload(perfect)
      expect(board.cells).toHaveLength(170)
      expect(board.cells.every((cell) => cell !== null)).toBe(true)
      expect(board.cells.slice(0, 4)).toEqual([4, 8, 3, 1])
    },
  )

  it('keeps live cells for a forged 170 score whose cleared bitmap leaves apples standing', () => {
    const forged = {
      mode: 'classic' as const,
      score: 170,
      digits: DIGITS_170,
      cleared: Array.from({ length: 170 }, (_, i) => i >= 10),
    }
    const board = boardFromPayload(forged)
    expect(board.cells.slice(0, 10).every((cell) => cell !== null)).toBe(true)
    expect(board.cells.slice(10).every((cell) => cell === null)).toBe(true)
  })

  it('round-trips a played game back to its final board', () => {
    const game = createGame({ mode: 'classic', seed: 'K7X2P9' })
    const opening = game.board.cells.map((cell) => String(cell)).join('')
    const rect = findValidRectangles(game.board)[0]
    const played = applySelection(game, rect).state
    const rebuilt = boardFromPayload(payloadFromGame(played, opening))
    expect(rebuilt.cells).toEqual(played.board.cells)
  })
})

import { describe, expect, it } from 'vitest'

import { applySelection, createGame, findValidRectangles } from '@/features/game'
import type { Board } from '@/features/game'

import { boardFromPayload, payloadFromGame } from './sharePayload'

const BOARD: Board = { rows: 2, cols: 2, cells: [1, 9, 2, 3] }
const OPENING_DIGITS = '1923'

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

  it('round-trips a played game back to its final board', () => {
    const game = createGame({ mode: 'classic', seed: 'K7X2P9' })
    const opening = game.board.cells.map((cell) => String(cell)).join('')
    const rect = findValidRectangles(game.board)[0]
    const played = applySelection(game, rect).state
    const rebuilt = boardFromPayload(payloadFromGame(played, opening))
    expect(rebuilt.cells).toEqual(played.board.cells)
  })
})

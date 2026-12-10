import { describe, expect, it } from 'vitest'

import type { Board } from '@/features/game'
import {
  applySelection,
  createGame,
  endGame,
  isValidClear,
  normalizeSeedCode,
  tick,
  undoMove,
  useHint,
} from '@/features/game'

function makeBoard(rows: number, cols: number, cells: (number | null)[]): Board {
  return { rows, cols, cells }
}

const SMALL: Board = makeBoard(2, 2, [1, 9, 2, 3])
const ROW_RECT = { r1: 0, c1: 0, r2: 0, c2: 1 }

describe('createGame', () => {
  it('classic starts with 120s, 3 undos, 3 hints, zero score', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    expect(game.timeLeft).toBe(120_000)
    expect(game.undoLeft).toBe(3)
    expect(game.hintLeft).toBe(3)
    expect(game.score).toBe(0)
    expect(game.status).toBe('playing')
    expect(game.stuck).toBe(false)
  })

  it('zen is untimed with unlimited undo and hint', () => {
    const game = createGame({ mode: 'zen', board: SMALL })
    expect(game.timeLeft).toBeNull()
    expect(game.undoLeft).toBeNull()
    expect(game.hintLeft).toBeNull()
  })

  it('blitz starts with 60s', () => {
    const game = createGame({ mode: 'blitz', board: SMALL })
    expect(game.timeLeft).toBe(60_000)
    expect(game.undoLeft).toBe(3)
  })

  it('draws a 6-char unambiguous seed when none is given', () => {
    const game = createGame({ mode: 'classic' })
    expect(game.seed).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/)
  })

  it('generates the identical board for the same seed', () => {
    const a = createGame({ mode: 'classic', seed: 'K7X2P9' })
    const b = createGame({ mode: 'classic', seed: 'K7X2P9' })
    expect(a.seed).toBe('K7X2P9')
    expect(a.board.cells).toEqual(b.board.cells)
  })

  it('stores no seed when a board override is passed', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    expect(game.seed).toBeNull()
  })
})

describe('normalizeSeedCode', () => {
  it('keeps alphabet characters and uppercases lowercase input', () => {
    expect(normalizeSeedCode('K7X2P9')).toBe('K7X2P9')
    expect(normalizeSeedCode('k7x2p9')).toBe('K7X2P9')
  })

  it('drops characters outside the alphabet, including the skipped lookalikes', () => {
    expect(normalizeSeedCode('AB中文 0O1!-')).toBe('AB')
  })

  it('returns an empty string when nothing valid remains', () => {
    expect(normalizeSeedCode('中文')).toBe('')
    expect(normalizeSeedCode('')).toBe('')
  })
})

describe('applySelection', () => {
  it('clears a valid rectangle, scores one point per apple, records the move', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    const { state, event } = applySelection(game, ROW_RECT)
    expect(event).toEqual({ type: 'cleared', count: 2 })
    expect(state.board.cells).toEqual([null, null, 2, 3])
    expect(state.score).toBe(2)
    expect(state.applesCleared).toBe(2)
    expect(state.undos).toHaveLength(1)
  })

  it('rejects an invalid rectangle without changing state', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    const bad = { r1: 1, c1: 0, r2: 1, c2: 1 }
    const { state, event } = applySelection(game, bad)
    expect(event).toEqual({ type: 'invalid' })
    expect(state.board.cells).toEqual([1, 9, 2, 3])
    expect(state.score).toBe(0)
  })

  it('blitz refunds 1 second per clear; classic does not', () => {
    const blitz = createGame({ mode: 'blitz', board: SMALL })
    const afterBlitz = applySelection(blitz, ROW_RECT).state
    expect(afterBlitz.timeLeft).toBe(61_000)

    const classic = createGame({ mode: 'classic', board: SMALL })
    const afterClassic = applySelection(classic, ROW_RECT).state
    expect(afterClassic.timeLeft).toBe(120_000)
  })

  it('tracks total granted time as the timer scale denominator', () => {
    const blitz = createGame({ mode: 'blitz', board: SMALL })
    expect(blitz.timeGranted).toBe(60_000)
    const afterBlitz = applySelection(blitz, ROW_RECT).state
    expect(afterBlitz.timeGranted).toBe(61_000)

    const classic = createGame({ mode: 'classic', board: SMALL })
    expect(applySelection(classic, ROW_RECT).state.timeGranted).toBe(120_000)

    expect(createGame({ mode: 'zen', board: SMALL }).timeGranted).toBeNull()
  })

  it('flags stuck when the remaining board has live cells but no valid move', () => {
    // only move is the [1,9] pair at columns 0-1; the rest sums to 9 and can never make 10
    const board = makeBoard(1, 6, [1, 9, 1, 1, 1, 5])
    const game = createGame({ mode: 'classic', board })
    const { state } = applySelection(game, { r1: 0, c1: 0, r2: 0, c2: 1 })
    expect(state.stuck).toBe(true)
    expect(state.status).toBe('playing')
  })

  it('ends the game when the board is fully cleared', () => {
    const board = makeBoard(2, 2, [1, 9, 2, 8])
    const game = createGame({ mode: 'classic', board })
    const { state } = applySelection(game, ROW_RECT)
    const final = applySelection(state, { r1: 1, c1: 0, r2: 1, c2: 1 })
    expect(final.event).toEqual({ type: 'cleared', count: 2 })
    expect(final.state.status).toBe('over')
    expect(final.state.stuck).toBe(false)
  })

  it('clears an offset multi-row rectangle (prefix corner correction)', () => {
    const board = makeBoard(3, 2, [1, 2, 3, 9, 4, 1])
    const game = createGame({ mode: 'classic', board })
    const { state, event } = applySelection(game, { r1: 1, c1: 1, r2: 2, c2: 1 })
    expect(event).toEqual({ type: 'cleared', count: 2 })
    expect(state.board.cells).toEqual([1, 2, 3, null, 4, null])
  })

  it('ignores input after the game is over', () => {
    const game = endGame(createGame({ mode: 'classic', board: SMALL }))
    const { state, event } = applySelection(game, ROW_RECT)
    expect(event).toEqual({ type: 'invalid' })
    expect(state.board.cells).toEqual([1, 9, 2, 3])
  })
})

describe('undoMove', () => {
  it('restores the last cleared cells and decrements the quota', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    const played = applySelection(game, ROW_RECT).state
    const { state, event } = undoMove(played)
    expect(event).toEqual({ type: 'undo', restored: 2 })
    expect(state.board.cells).toEqual([1, 9, 2, 3])
    expect(state.score).toBe(0)
    expect(state.undoLeft).toBe(2)
    expect(state.stuck).toBe(false)
  })

  it('keeps granted time on undo; re-clearing grants again', () => {
    const blitz = createGame({ mode: 'blitz', board: SMALL })
    const cleared = applySelection(blitz, ROW_RECT).state
    expect(cleared.timeGranted).toBe(61_000)
    const undone = undoMove(cleared).state
    expect(undone.timeLeft).toBe(61_000)
    expect(undone.timeGranted).toBe(61_000)
    const recleared = applySelection(undone, ROW_RECT).state
    expect(recleared.timeLeft).toBe(62_000)
    expect(recleared.timeGranted).toBe(62_000)
  })

  it('refuses when the quota is exhausted', () => {
    const board = makeBoard(2, 6, [1, 9, 2, 8, 3, 7, 4, 6, 5, 5, 9, 1])
    let game = createGame({ mode: 'classic', board })
    const row = (c1: number, c2: number) => ({ r1: 0, c1, r2: 0, c2 })
    game = applySelection(game, row(0, 1)).state
    game = applySelection(game, row(2, 3)).state
    game = applySelection(game, row(4, 5)).state
    expect(game.score).toBe(6)
    game = undoMove(game).state
    game = undoMove(game).state
    const third = undoMove(game)
    expect(third.state.undoLeft).toBe(0)
    const fourth = undoMove(third.state)
    expect(fourth.event).toEqual({ type: 'undo-unavailable' })
    expect(fourth.state.score).toBe(0)
    expect(fourth.state.board.cells).toEqual(board.cells)
  })

  it('zen undoes without consuming a quota', () => {
    const board = makeBoard(2, 6, [1, 9, 2, 8, 3, 7, 4, 6, 5, 5, 9, 1])
    let game = createGame({ mode: 'zen', board })
    game = applySelection(game, { r1: 0, c1: 0, r2: 0, c2: 1 }).state
    game = applySelection(game, { r1: 0, c1: 2, r2: 0, c2: 3 }).state
    const first = undoMove(game)
    expect(first.event).toEqual({ type: 'undo', restored: 2 })
    expect(first.state.undoLeft).toBeNull()
    const second = undoMove(first.state)
    expect(second.event).toEqual({ type: 'undo', restored: 2 })
    expect(second.state.score).toBe(0)
  })
})

describe('tick', () => {
  it('counts down timed modes and ends at zero', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    const later = tick(game, 5_000)
    expect(later.timeLeft).toBe(115_000)
    const done = tick(later, 120_000)
    expect(done.timeLeft).toBe(0)
    expect(done.status).toBe('over')
  })

  it('does nothing in zen', () => {
    const game = createGame({ mode: 'zen', board: SMALL })
    expect(tick(game, 999_999).timeLeft).toBeNull()
    expect(tick(game, 999_999).status).toBe('playing')
  })

  it('returns the same state once the game is over', () => {
    const game = endGame(createGame({ mode: 'classic', board: SMALL }))
    expect(tick(game, 5_000)).toBe(game)
  })
})

describe('useHint', () => {
  it('returns a currently valid rectangle and consumes a hint', () => {
    const game = createGame({ mode: 'classic', board: SMALL })
    const { state, hint } = useHint(game)
    if (hint === null) expect.unreachable('a valid rectangle exists')
    expect(isValidClear(SMALL, hint)).toBe(true)
    expect(state.hintLeft).toBe(2)
  })

  it('chooses the valid rectangle with the most apples', () => {
    // 2-apple pair at columns 0-1, 4-apple run at columns 2-5
    const board = makeBoard(1, 6, [9, 1, 1, 2, 3, 4])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 2, r2: 0, c2: 5 })
  })

  it('prefers more apples over a larger box that spans gaps', () => {
    // a 2-apple pair spanning two gaps holds the largest box (5 cells);
    // a 4-apple run sits to its right
    const board = makeBoard(1, 9, [1, null, null, 9, null, 1, 2, 3, 4])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 5, r2: 0, c2: 8 })
  })

  it('breaks an apple-count tie toward the top-most rectangle', () => {
    // every valid rectangle holds 2 apples; the bottom row's spans two gaps
    const board = makeBoard(2, 4, [1, 9, 5, 5, 5, null, null, 5])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 0, r2: 0, c2: 1 })
  })

  it('breaks a tie on the same top row toward the left-most rectangle', () => {
    // every valid rectangle holds 2 apples; the left-most column pair stands
    // one row taller than the top row's pair
    const board = makeBoard(2, 4, [9, 9, 2, 8, 1, null, null, null])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 0, r2: 1, c2: 0 })
  })

  it('breaks a tie on the boxes as they are drawn, not on empty cells above them', () => {
    // three 2-apple pairs: the vertical pair in column 0 sits a row lower,
    // but its rectangle reaches the empty top row
    const board = makeBoard(3, 2, [null, 1, 1, 9, 9, 5])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 1, r2: 1, c2: 1 })
  })

  it('breaks a full tie toward the box with the nearer bottom edge', () => {
    // the horizontal 5+5 and the vertical 5+5 share their top-left apple
    const board = makeBoard(2, 2, [5, 5, 5, null])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 0, r2: 0, c2: 1 })
  })

  it('returns null without consuming a hint when no valid rectangle exists', () => {
    const board = makeBoard(1, 4, [null, null, 9, null])
    const game = createGame({ mode: 'classic', board })
    const { state, hint } = useHint(game)
    expect(hint).toBeNull()
    expect(state.hintLeft).toBe(3)
  })

  it('shrinks emptied edge columns off the hint — it wraps only the live apples', () => {
    // 1+9 live at columns 2-3; the largest candidate spans emptied edge cells
    const board = makeBoard(1, 5, [null, null, 1, 9, null])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 0, c1: 2, r2: 0, c2: 3 })
  })

  it('shrinks emptied edge rows off the hint — it wraps only the live apples', () => {
    // 1+9 live at row 1; the largest candidate spans emptied rows above and below
    const board = makeBoard(3, 2, [null, null, 1, 9, null, null])
    const game = createGame({ mode: 'classic', board })
    const { hint } = useHint(game)
    expect(hint).toEqual({ r1: 1, c1: 0, r2: 1, c2: 1 })
  })

  it('returns null when the quota is exhausted', () => {
    // each hinted pair is cleared in turn, so every press finds the last hint gone
    let game = createGame({ mode: 'classic', board: makeBoard(3, 2, [1, 9, 2, 8, 3, 7]) })
    for (let i = 0; i < 3; i++) {
      const { state, hint } = useHint(game)
      if (hint === null) expect.unreachable('a hint is left')
      expect(state.hintLeft).toBe(2 - i)
      game = applySelection(state, hint).state
    }
    const fourth = useHint(game)
    expect(fourth.hint).toBeNull()
    expect(fourth.state.hintLeft).toBe(0)
  })

  it('zen hints are unlimited', () => {
    let game = createGame({ mode: 'zen', board: makeBoard(3, 2, [1, 9, 2, 8, 3, 7]) })
    for (let i = 0; i < 3; i++) {
      const { state, hint } = useHint(game)
      if (hint === null) expect.unreachable('zen never runs out')
      expect(state.hintLeft).toBeNull()
      game = applySelection(state, hint).state
    }
  })

  it('keeps a hint on the board through a clear elsewhere, and does nothing while it is there', () => {
    // two disjoint pairs: the hint takes the left one, the clear takes the right one
    let game = createGame({ mode: 'classic', board: makeBoard(1, 4, [1, 9, 2, 8]) })
    game = useHint(game).state
    const requested = game.hint
    if (requested === null) expect.unreachable('the hint was requested')
    expect(requested).toEqual({ r1: 0, c1: 0, r2: 0, c2: 1 })
    game = applySelection(game, { r1: 0, c1: 2, r2: 0, c2: 3 }).state
    expect(game.hint).toEqual(requested)
    expect(isValidClear(game.board, requested)).toBe(true)
    const pressed = useHint(game)
    expect(pressed.hint).toBeNull()
    expect(pressed.state.hintLeft).toBe(2)
  })

  it('brings the hint back when an undo makes it a valid clear again', () => {
    // 9+1 and 1+9 share the middle apple: clearing the right pair takes an
    // apple from the hinted left pair, and the undo returns it
    let game = createGame({ mode: 'classic', board: makeBoard(1, 3, [9, 1, 9]) })
    game = useHint(game).state
    const requested = game.hint
    if (requested === null) expect.unreachable('the hint was requested')
    game = applySelection(game, { r1: 0, c1: 1, r2: 0, c2: 2 }).state
    expect(isValidClear(game.board, requested)).toBe(false)
    game = undoMove(game).state
    expect(game.hint).toEqual(requested)
    expect(isValidClear(game.board, requested)).toBe(true)
    const pressed = useHint(game)
    expect(pressed.hint).toBeNull()
    expect(pressed.state.hintLeft).toBe(2)
  })

  it('lets a press work again once an undo restores an apple inside the hinted box', () => {
    // clearing 2+8 opens a gap; the hint then spans it as 9, gap, 1, and the
    // undo fills the gap, so the box no longer totals 10
    let game = createGame({ mode: 'classic', board: makeBoard(2, 3, [9, 2, 1, 3, 8, 4]) })
    game = applySelection(game, { r1: 0, c1: 1, r2: 1, c2: 1 }).state
    game = useHint(game).state
    expect(game.hint).toEqual({ r1: 0, c1: 0, r2: 0, c2: 2 })
    game = undoMove(game).state
    const requested = game.hint
    if (requested === null) expect.unreachable('the hint was requested')
    expect(isValidClear(game.board, requested)).toBe(false)
    const pressed = useHint(game)
    expect(pressed.hint).toEqual({ r1: 0, c1: 1, r2: 1, c2: 1 })
    expect(pressed.state.hintLeft).toBe(1)
  })
})

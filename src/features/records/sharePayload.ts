import { BOARD_COLS, BOARD_ROWS } from '../game'
import type { Board, GameState } from '@/features/game'

import type { SharePayload } from './shareCode'

// The share payload's digits are the OPENING board, captured at game start;
// cleared is derived live from the final board. Keeping both mappings here
// (and in boardFromPayload) pins the polarity in one place.
export function payloadFromGame(game: GameState, openingDigits: string): SharePayload {
  return {
    mode: game.mode,
    score: game.score,
    digits: openingDigits,
    cleared: game.board.cells.map((cell) => cell === null),
  }
}

export function boardFromPayload(payload: SharePayload): Board {
  return {
    rows: BOARD_ROWS,
    cols: BOARD_COLS,
    cells: Array.from({ length: BOARD_ROWS * BOARD_COLS }, (_, i) =>
      payload.cleared[i] ? null : Number(payload.digits[i]),
    ),
  }
}

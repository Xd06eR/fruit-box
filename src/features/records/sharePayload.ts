import { BOARD_COLS, BOARD_ROWS } from '../game'
import type { Board, GameState } from '@/features/game'

import { elapsedTimeTenths } from './clearTime'
import { isPerfect, type SharePayload } from './shareCode'

const BOARD_CELLS = BOARD_ROWS * BOARD_COLS

// The share payload's digits are the OPENING board, captured at game start;
// cleared is derived live from the final board. Keeping both mappings here
// (and in boardFromPayload) pins the polarity in one place.
export function payloadFromGame(game: GameState, openingDigits: string): SharePayload {
  const timeTenths =
    game.score === BOARD_CELLS && game.applesCleared === BOARD_CELLS
      ? elapsedTimeTenths(game.timeGranted, game.timeLeft)
      : undefined
  return {
    mode: game.mode,
    score: game.score,
    digits: openingDigits,
    cleared: game.board.cells.map((cell) => cell === null),
    ...(timeTenths !== undefined ? { timeTenths } : {}),
  }
}

export function boardFromPayload(payload: SharePayload): Board {
  // A perfect clear's all-null bitmap would read as an empty/broken cloth next
  // to 170/170; redraw the opening board that Play this board deals.
  const perfect = isPerfect(payload)
  return {
    rows: BOARD_ROWS,
    cols: BOARD_COLS,
    cells: Array.from({ length: BOARD_ROWS * BOARD_COLS }, (_, i) =>
      !perfect && payload.cleared[i] ? null : Number(payload.digits[i]),
    ),
  }
}

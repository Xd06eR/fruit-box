export type { Board, Mode, Rect } from './types'
export { findValidBoxes, findValidRectangles, isStuck, isValidClear } from './board'
export { BOARD_COLS, BOARD_ROWS } from './board'
export { generateBoard } from './boardGenerator'
export {
  applySelection,
  canHint,
  canUndo,
  createGame,
  endGame,
  hintOnBoard,
  normalizeSeedCode,
  tick,
  undoMove,
  useHint,
} from './engine'
export type { CreateGameOptions, GameEvent, GameState, Move } from './engine'

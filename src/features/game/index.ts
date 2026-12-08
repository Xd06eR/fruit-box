export type { Board, Mode, Rect } from './types'
export { findValidRectangles, isStuck, isValidClear, generateBoard, sampleSolution } from './board'
export type { GeneratedBoard } from './board'
export { BOARD_COLS, BOARD_ROWS } from './board'
export {
  applySelection,
  createGame,
  endGame,
  normalizeSeedCode,
  tick,
  undoMove,
  useHint,
} from './engine'
export type { CreateGameOptions, GameEvent, GameState, Move } from './engine'

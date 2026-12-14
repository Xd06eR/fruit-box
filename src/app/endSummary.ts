import type { GameState } from '@/features/game'

export interface EndChip {
  kind: 'time' | 'seed' | 'best'
  label: string
}

export interface EndSummary {
  title: 'Perfect!' | 'No moves left' | 'Game over'
  score: number
  totalCells: number
  chips: EndChip[]
}

type EndSummaryInput = Pick<
  GameState,
  'applesCleared' | 'stuck' | 'score' | 'seed' | 'timeLeft' | 'timeGranted'
>

export function buildEndSummary(
  game: EndSummaryInput,
  isNewBest: boolean,
  totalCells: number,
): EndSummary {
  const perfect = game.applesCleared === totalCells
  const title = perfect ? 'Perfect!' : game.stuck ? 'No moves left' : 'Game over'
  const chips: EndChip[] = []
  if (perfect && game.timeLeft !== null && game.timeGranted !== null) {
    const tenths = Math.max(0, Math.floor((game.timeGranted - game.timeLeft) / 100))
    chips.push({ kind: 'time', label: `Time ${(tenths / 10).toFixed(1)}s` })
  }
  if (game.seed !== null) chips.push({ kind: 'seed', label: game.seed })
  if (isNewBest && game.score > 0) chips.push({ kind: 'best', label: 'New best!' })
  return { title, score: game.score, totalCells, chips }
}

// A help figure's staged board: a mid-game scrap whose enclosed digits teach
// one gesture beat. Data only — buildHelpScene in main.ts renders it.
export interface HelpSceneSpec {
  // 5 rows of 8 tokens; a digit, or '.' for an already-cleared cell
  grid: string[]
  // the band's cell span, inclusive
  target: { r1: number; c1: number; r2: number; c2: number }
  // the end beat: red at exactly 10, yellow otherwise
  sum10: boolean
}

export const HELP_SCENES: Record<'drag' | 'release' | 'gaps', HelpSceneSpec> = {
  drag: {
    grid: [
      '6 . 8 3 . 9 5 2',
      '7 4 4 2 1 . 6 .',
      '3 . . . . 8 4 9',
      '. 5 7 9 3 . 1 8',
      '2 8 . 6 5 4 . 7',
    ],
    target: { r1: 1, c1: 2, r2: 1, c2: 4 },
    sum10: false,
  },
  release: {
    grid: [
      '9 4 . 7 2 8 . 6',
      '5 3 . 2 . 3 1 4',
      '. 8 6 . 5 . . 2',
      '4 . 9 1 7 . 3 8',
      '. 2 5 8 . 6 9 .',
    ],
    target: { r1: 1, c1: 3, r2: 2, c2: 5 },
    sum10: true,
  },
  gaps: {
    grid: [
      '3 7 . 5 9 . 2 8',
      '6 1 . . 2 . . 5',
      '4 . 3 . . 4 . 6',
      '. 9 6 2 . 7 1 3',
      '8 . 4 6 5 . 9 2',
    ],
    target: { r1: 1, c1: 1, r2: 2, c2: 5 },
    sum10: true,
  },
}

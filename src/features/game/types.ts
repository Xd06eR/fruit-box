export interface Board {
  rows: number
  cols: number
  cells: (number | null)[]
}

export interface Rect {
  r1: number
  c1: number
  r2: number
  c2: number
}

export type Mode = 'classic' | 'zen' | 'blitz'

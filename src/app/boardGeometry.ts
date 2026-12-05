import type { Rect } from '@/features/game'

// Cell-space geometry for the board's pixel interactions. On clearly-portrait
// screens the board displays transposed (10 visual cols × 17 visual rows):
// visual x then carries logical rows and visual y carries logical cols. The
// transposed flag comes from #app's data-board attribute, the same state the
// CSS grid flip reads, so the math can never disagree with the display.

// cells whose centers fall inside the pixel drag rect, as an inclusive
// cell-space rect (local px throughout)
export function dragRectCells(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  gridW: number,
  gridH: number,
  cols: number,
  rows: number,
  transposed: boolean,
): Rect | null {
  const xCells = transposed ? rows : cols
  const yCells = transposed ? cols : rows
  const cellW = gridW / xCells
  const cellH = gridH / yCells
  const x1 = Math.min(ax, bx)
  const x2 = Math.max(ax, bx)
  const y1 = Math.min(ay, by)
  const y2 = Math.max(ay, by)
  // intersect with the grid, never clamp: a drag fully outside it (a margin
  // drag) encloses no cell centers and must select nothing
  const xi1 = Math.max(0, Math.ceil(x1 / cellW - 0.5))
  const xi2 = Math.min(xCells - 1, Math.floor(x2 / cellW - 0.5))
  const yi1 = Math.max(0, Math.ceil(y1 / cellH - 0.5))
  const yi2 = Math.min(yCells - 1, Math.floor(y2 / cellH - 0.5))
  if (xi1 > xi2 || yi1 > yi2) return null
  return transposed
    ? { r1: xi1, c1: yi1, r2: xi2, c2: yi2 }
    : { r1: yi1, c1: xi1, r2: yi2, c2: xi2 }
}

// a rect's position over the grid in percents, so hint/reveal marks track
// board resizes without re-measuring
export function markGeometry(
  rect: Rect,
  cols: number,
  rows: number,
  transposed: boolean,
): { left: number; top: number; width: number; height: number } {
  const colSpan = rect.c2 - rect.c1 + 1
  const rowSpan = rect.r2 - rect.r1 + 1
  return transposed
    ? {
        left: (rect.r1 / rows) * 100,
        top: (rect.c1 / cols) * 100,
        width: (rowSpan / rows) * 100,
        height: (colSpan / cols) * 100,
      }
    : {
        left: (rect.c1 / cols) * 100,
        top: (rect.r1 / rows) * 100,
        width: (colSpan / cols) * 100,
        height: (rowSpan / rows) * 100,
      }
}

import type { Rect } from '@/features/game'

// Cell-space geometry for the board's pixel interactions. On clearly-portrait
// screens the board displays transposed (10 visual cols × 17 visual rows):
// visual x then carries logical rows and visual y carries logical cols. The
// transposed flag comes from #app's data-board attribute, the same state the
// CSS grid flip reads, so the math can never disagree with the display.

export interface GridBox {
  left: number
  top: number
  width: number
  height: number
  offsetWidth: number
  offsetHeight: number
}

// Post-zoom client px -> local grid px. Each axis scales independently:
// fractional getBoundingClientRect() sizes must never skew one axis against
// the integer offsetWidth/offsetHeight grid used for hit-testing.
export function toLocalPoint(clientX: number, clientY: number, box: GridBox): { x: number; y: number } {
  return {
    x: ((clientX - box.left) / box.width) * box.offsetWidth,
    y: ((clientY - box.top) / box.height) * box.offsetHeight,
  }
}

// Half a post-zoom pixel in local px: absorbs integer clientX/clientY rounding
// so an axis-locked drag along a row or column center still encloses its cells.
export function halfPixelTolerance(box: GridBox): number {
  const scaleX = box.width / box.offsetWidth
  const scaleY = box.height / box.offsetHeight
  return 0.5 / Math.min(scaleX, scaleY)
}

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
  tolPx = 0,
): Rect | null {
  const xCells = transposed ? rows : cols
  const yCells = transposed ? cols : rows
  const cellW = gridW / xCells
  const cellH = gridH / yCells
  // tolPx absorbs integer pointer quantization; 1e-9 absorbs float64 round-off
  // so a zero-thickness drag on a cell-center line still encloses that line
  const tolX = tolPx / cellW + 1e-9
  const tolY = tolPx / cellH + 1e-9
  const x1 = Math.min(ax, bx)
  const x2 = Math.max(ax, bx)
  const y1 = Math.min(ay, by)
  const y2 = Math.max(ay, by)
  // intersect with the grid, never clamp: a drag fully outside it (a margin
  // drag) encloses no cell centers and must select nothing
  const xi1 = Math.max(0, Math.ceil(x1 / cellW - 0.5 - tolX))
  const xi2 = Math.min(xCells - 1, Math.floor(x2 / cellW - 0.5 + tolX))
  const yi1 = Math.max(0, Math.ceil(y1 / cellH - 0.5 - tolY))
  const yi2 = Math.min(yCells - 1, Math.floor(y2 / cellH - 0.5 + tolY))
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

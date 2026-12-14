import { describe, expect, it } from 'vitest'

import { dragRectCells, halfPixelTolerance, markGeometry, toLocalPoint } from './boardGeometry'
import type { GridBox } from './boardGeometry'

// a 17×10 logical board: 1700×1000 local px untransposed (100px cells);
// transposed the visual grid is 10 cols × 17 rows over 1000×1700 (100px cells)
describe('dragRectCells', () => {
  it('maps a pixel drag to the enclosed cell rect', () => {
    expect(dragRectCells(150, 250, 450, 550, 1700, 1000, 17, 10, false)).toEqual({
      r1: 2,
      c1: 1,
      r2: 5,
      c2: 4,
    })
  })

  it('normalizes a bottom-right to top-left drag', () => {
    expect(dragRectCells(450, 550, 150, 250, 1700, 1000, 17, 10, false)).toEqual({
      r1: 2,
      c1: 1,
      r2: 5,
      c2: 4,
    })
  })

  it('selects nothing when the drag stays in the margin', () => {
    expect(dragRectCells(-80, 100, -10, 300, 1700, 1000, 17, 10, false)).toBeNull()
  })

  it('clamps to the far edge cells', () => {
    expect(dragRectCells(1600, 900, 5000, 5000, 1700, 1000, 17, 10, false)).toEqual({
      r1: 9,
      c1: 16,
      r2: 9,
      c2: 16,
    })
  })

  it('maps visual x to logical rows and visual y to logical cols when transposed', () => {
    expect(dragRectCells(150, 250, 350, 550, 1000, 1700, 17, 10, true)).toEqual({
      r1: 1,
      c1: 2,
      r2: 3,
      c2: 5,
    })
  })

  it('selects nothing in the margin when transposed', () => {
    expect(dragRectCells(-80, 100, -10, 300, 1000, 1700, 17, 10, true)).toBeNull()
  })
})

describe('markGeometry', () => {
  it('positions a rect in grid percents', () => {
    const g = markGeometry({ r1: 0, c1: 0, r2: 1, c2: 2 }, 17, 10, false)
    expect(g.left).toBe(0)
    expect(g.top).toBe(0)
    expect(g.width).toBeCloseTo((3 / 17) * 100)
    expect(g.height).toBeCloseTo(20)
  })

  it('swaps the axes when transposed', () => {
    const g = markGeometry({ r1: 2, c1: 1, r2: 3, c2: 5 }, 17, 10, true)
    expect(g.left).toBeCloseTo(20)
    expect(g.width).toBeCloseTo(20)
    expect(g.top).toBeCloseTo((1 / 17) * 100)
    expect(g.height).toBeCloseTo((5 / 17) * 100)
  })
})

// Fractional post-zoom getBoundingClientRect() paired with integer-rounded
// local offsetWidth/offsetHeight, as measured at 1366x768 (zoom 1).
function makeGridBox(zoom: number, transposed = false): GridBox {
  const localW = transposed ? 532.171875 : 923.484375
  const localH = transposed ? 923.484375 : 532.171875
  return {
    left: 120.34375 * zoom,
    top: 88.625 * zoom,
    width: Math.round(localW * zoom * 64) / 64,
    height: Math.round(localH * zoom * 64) / 64,
    offsetWidth: Math.round(localW),
    offsetHeight: Math.round(localH),
  }
}

function centerClient(box: GridBox, visualCol: number, visualRow: number, transposed = false) {
  const xCells = transposed ? 10 : 17
  const yCells = transposed ? 17 : 10
  return {
    x: box.left + ((visualCol + 0.5) / xCells) * box.width,
    y: box.top + ((visualRow + 0.5) / yCells) * box.height,
  }
}

function dragClient(
  box: GridBox,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  transposed = false,
) {
  const a = toLocalPoint(ax, ay, box)
  const b = toLocalPoint(bx, by, box)
  return dragRectCells(
    a.x,
    a.y,
    b.x,
    b.y,
    box.offsetWidth,
    box.offsetHeight,
    17,
    10,
    transposed,
    halfPixelTolerance(box),
  )
}

describe('fractional-grid client drags', () => {
  it.each([1, 1.25, 1.5, 2])('encloses a whole row on pure horizontal center drags at zoom %s', (zoom) => {
    const box = makeGridBox(zoom)
    for (let row = 0; row < 10; row++) {
      const a = centerClient(box, 3, row)
      const b = centerClient(box, 6, row)
      for (const round of [false, true]) {
        const ax = round ? Math.round(a.x) : a.x
        const ay = round ? Math.round(a.y) : a.y
        const bx = round ? Math.round(b.x) : b.x
        const by = round ? Math.round(b.y) : b.y
        expect(dragClient(box, ax, ay, bx, by)).toEqual({ r1: row, c1: 3, r2: row, c2: 6 })
      }
    }
  })

  it.each([1, 1.25, 1.5, 2])('encloses a whole column on pure vertical center drags at zoom %s', (zoom) => {
    const box = makeGridBox(zoom)
    for (let col = 0; col < 17; col++) {
      const a = centerClient(box, col, 2)
      const b = centerClient(box, col, 6)
      expect(dragClient(box, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y))).toEqual({
        r1: 2,
        c1: col,
        r2: 6,
        c2: col,
      })
    }
  })

  it('keeps both endpoint rows across all 45 integer-pointer vertical spans', () => {
    const box = makeGridBox(1)
    for (let r1 = 0; r1 < 10; r1++) {
      for (let r2 = r1 + 1; r2 < 10; r2++) {
        const a = centerClient(box, 5, r1)
        const b = centerClient(box, 5, r2)
        expect(dragClient(box, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y))).toEqual({
          r1,
          c1: 5,
          r2,
          c2: 5,
        })
      }
    }
  })

  it('preserves logical endpoints in both directions under the portrait transpose', () => {
    const box = makeGridBox(1.25, true)
    const forwardA = centerClient(box, 2, 3, true)
    const forwardB = centerClient(box, 5, 4, true)
    expect(
      dragClient(box, Math.round(forwardA.x), Math.round(forwardA.y), Math.round(forwardB.x), Math.round(forwardB.y), true),
    ).toEqual({ r1: 2, c1: 3, r2: 5, c2: 4 })
    expect(
      dragClient(box, Math.round(forwardB.x), Math.round(forwardB.y), Math.round(forwardA.x), Math.round(forwardA.y), true),
    ).toEqual({ r1: 2, c1: 3, r2: 5, c2: 4 })
  })

  it('still rejects horizontal drags off the row center, halfway between rows, and margin-only drags', () => {
    const box = makeGridBox(1)
    const a = centerClient(box, 3, 0)
    const b = centerClient(box, 6, 0)
    const nextRow = centerClient(box, 3, 1)
    expect(dragClient(box, a.x, a.y + 3, b.x, b.y + 3)).toBeNull()
    const midY = (a.y + nextRow.y) / 2
    expect(dragClient(box, a.x, midY, b.x, midY)).toBeNull()
    expect(dragClient(box, box.left - 40, box.top - 20, box.left - 5, box.top - 10)).toBeNull()
  })

  it('accepts fractional touch/DPI coordinates on row centers and rejects them halfway between rows', () => {
    for (const zoom of [0.5, 1]) {
      const box = makeGridBox(zoom)
      const a = centerClient(box, 3, 4)
      const b = centerClient(box, 6, 4)
      const nextRow = centerClient(box, 3, 5)
      for (const step of [0, 0.2, 0.4, 0.5]) {
        expect(dragClient(box, a.x + step, a.y + step, b.x + step, b.y + step)).toEqual({
          r1: 4,
          c1: 3,
          r2: 4,
          c2: 6,
        })
      }
      expect(dragClient(box, a.x + 0.6, a.y + 0.6, b.x + 0.6, b.y + 0.6)).toBeNull()
      const midY = (a.y + nextRow.y) / 2
      expect(dragClient(box, a.x, midY, b.x, midY)).toBeNull()
    }
  })
})

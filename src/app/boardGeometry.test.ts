import { describe, expect, it } from 'vitest'

import { dragRectCells, markGeometry } from './boardGeometry'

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

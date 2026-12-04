import { describe, expect, it } from 'vitest'

import { HELP_SCENES } from './helpScenes'

const ROWS = 5
const COLS = 8

describe('HELP_SCENES teaching contract', () => {
  for (const [name, spec] of Object.entries(HELP_SCENES)) {
    it(`${name}: grid is ${ROWS}x${COLS} of digits or cleared tokens`, () => {
      expect(spec.grid).toHaveLength(ROWS)
      for (const row of spec.grid) {
        const tokens = row.split(' ')
        expect(tokens).toHaveLength(COLS)
        for (const token of tokens) {
          expect(token === '.' || /^[1-9]$/.test(token)).toBe(true)
        }
      }
    })

    it(`${name}: enclosed digits sum to 10 exactly when sum10`, () => {
      let sum = 0
      for (let r = spec.target.r1; r <= spec.target.r2; r++) {
        const tokens = spec.grid[r].split(' ')
        for (let c = spec.target.c1; c <= spec.target.c2; c++) {
          if (tokens[c] !== '.') sum += Number(tokens[c])
        }
      }
      expect(sum === 10).toBe(spec.sum10)
    })

    it(`${name}: the band hugs the apples' bounding box`, () => {
      // every boundary line of the target holds at least one apple, so the
      // band never overreaches the apples; interior lines may be fully
      // cleared — spanning them is the gaps beat's teaching content
      const at = (r: number, c: number) => spec.grid[r].split(' ')[c]
      const rowHasApple = (r: number) => {
        for (let c = spec.target.c1; c <= spec.target.c2; c++) if (at(r, c) !== '.') return true
        return false
      }
      const colHasApple = (c: number) => {
        for (let r = spec.target.r1; r <= spec.target.r2; r++) if (at(r, c) !== '.') return true
        return false
      }
      expect(rowHasApple(spec.target.r1)).toBe(true)
      expect(rowHasApple(spec.target.r2)).toBe(true)
      expect(colHasApple(spec.target.c1)).toBe(true)
      expect(colHasApple(spec.target.c2)).toBe(true)
    })

    it(`${name}: target keeps a one-cell margin from the grid edge`, () => {
      // the band's 4px pad and the 18px pointer live inside that margin,
      // clear of the scene's overflow: hidden
      expect(spec.target.r1).toBeGreaterThanOrEqual(1)
      expect(spec.target.c1).toBeGreaterThanOrEqual(1)
      expect(spec.target.r2).toBeLessThanOrEqual(ROWS - 2)
      expect(spec.target.c2).toBeLessThanOrEqual(COLS - 2)
    })
  }
})

import { describe, expect, it } from 'vitest'

import { elapsedTimeTenths, formatTimeTenths } from './clearTime'

describe('elapsedTimeTenths', () => {
  it('derives elapsed tenths from granted minus remaining time', () => {
    expect(elapsedTimeTenths(120_000, 72_680)).toBe(473)
  })

  it('counts Blitz refunds as granted time rather than elapsed time and truncates to 0.1s', () => {
    expect(elapsedTimeTenths(61_000, 13_750)).toBe(472)
  })

  it('returns undefined for untimed modes where both timer fields are null', () => {
    expect(elapsedTimeTenths(null, null)).toBeUndefined()
  })

  it('clamps negative elapsed time to zero', () => {
    expect(elapsedTimeTenths(120_000, 120_400)).toBe(0)
  })
})

describe('formatTimeTenths', () => {
  it.each([
    [0, '0.0s'],
    [473, '47.3s'],
    [1205, '120.5s'],
  ])('formats %i tenths as %s', (tenths, expected) => {
    expect(formatTimeTenths(tenths)).toBe(expected)
  })
})

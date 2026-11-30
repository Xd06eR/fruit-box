import { describe, expect, it } from 'vitest'

import { parseRecords, updateBest } from '@/features/records'
import type { RecordEntry } from '@/features/records'

function entry(score: number, date = '2026-11-22'): RecordEntry {
  return {
    score,
    cleared: new Array<boolean>(170).fill(false),
    digits: '4831'.repeat(42) + '12',
    date,
  }
}

describe('updateBest', () => {
  it('sets the record when none exists', () => {
    const records = updateBest({}, 'classic', entry(120))
    expect(records.classic?.score).toBe(120)
  })

  it('keeps the existing record when the new score is lower or equal', () => {
    const first = updateBest({}, 'classic', entry(120, '2026-11-20'))
    const lower = updateBest(first, 'classic', entry(100, '2026-11-21'))
    expect(lower.classic?.score).toBe(120)
    expect(lower.classic?.date).toBe('2026-11-20')
    const tied = updateBest(first, 'classic', entry(120, '2026-11-21'))
    expect(tied.classic?.date).toBe('2026-11-20')
  })

  it('replaces the record when the new score is higher', () => {
    const first = updateBest({}, 'blitz', entry(80))
    const better = updateBest(first, 'blitz', entry(95, '2026-11-23'))
    expect(better.blitz?.score).toBe(95)
    expect(better.blitz?.date).toBe('2026-11-23')
  })

  it('does not touch other modes', () => {
    const records = updateBest({}, 'zen', entry(170))
    const updated = updateBest(records, 'classic', entry(50))
    expect(updated.zen?.score).toBe(170)
    expect(updated.classic?.score).toBe(50)
  })
})

describe('parseRecords', () => {
  it('accepts valid persisted records', () => {
    const parsed = parseRecords({ classic: entry(140) })
    expect(parsed.classic?.score).toBe(140)
  })

  it('returns an empty object for malformed data', () => {
    expect(parseRecords(null)).toEqual({})
    expect(parseRecords('nonsense')).toEqual({})
    expect(parseRecords({ classic: { score: -5, cleared: [], date: 3 } })).toEqual({})
    const noDigits = { score: 100, cleared: new Array<boolean>(170).fill(false), date: 'x' }
    expect(parseRecords({ classic: noDigits })).toEqual({})
  })

  it('drops unknown mode keys and invalid entries', () => {
    const parsed = parseRecords({
      classic: entry(140),
      marathon: entry(1),
      zen: { score: 'lots', cleared: new Array<boolean>(170).fill(true), date: 'x' },
    })
    expect(Object.keys(parsed).sort()).toEqual(['classic'])
  })
})

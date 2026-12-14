import { afterEach, describe, expect, it, vi } from 'vitest'

import { loadRecords, parseRecords, saveRecords, updateBest } from '@/features/records'
import type { RecordEntry } from '@/features/records'

function entry(score: number, date = '2026-11-22', timeTenths?: number): RecordEntry {
  return {
    score,
    cleared: new Array<boolean>(170).fill(false),
    digits: '4831'.repeat(42) + '12',
    date,
    ...(timeTenths !== undefined ? { timeTenths } : {}),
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

  it('replaces a timed 170/170 record when a new 170/170 clear is strictly faster', () => {
    const first = updateBest({}, 'classic', entry(170, '2026-11-20', 582))
    const faster = updateBest(first, 'classic', entry(170, '2026-11-21', 473))
    expect(faster).not.toBe(first)
    expect(faster.classic?.timeTenths).toBe(473)
    expect(faster.classic?.date).toBe('2026-11-21')
  })

  it('keeps the existing 170/170 record when the new clear is slower or ties at the same tenth', () => {
    const first = updateBest({}, 'blitz', entry(170, '2026-11-20', 473))
    expect(updateBest(first, 'blitz', entry(170, '2026-11-21', 475))).toBe(first)
    expect(updateBest(first, 'blitz', entry(170, '2026-11-21', 473))).toBe(first)
  })

  it('establishes a time baseline when a timed 170/170 beats a legacy record without a time', () => {
    const legacy = updateBest({}, 'classic', entry(170, '2026-11-20'))
    const timed = updateBest(legacy, 'classic', entry(170, '2026-11-21', 582))
    expect(timed).not.toBe(legacy)
    expect(timed.classic?.timeTenths).toBe(582)
    expect(timed.classic?.date).toBe('2026-11-21')
  })

  it('never tie-breaks equal non-perfect scores on time', () => {
    const first = updateBest({}, 'blitz', entry(142, '2026-11-20', 900))
    expect(updateBest(first, 'blitz', entry(142, '2026-11-21', 800))).toBe(first)
  })

  it('keeps an untimed Zen 170/170 record capped once set', () => {
    const first = updateBest({}, 'zen', entry(170, '2026-11-20'))
    expect(updateBest(first, 'zen', entry(170, '2026-11-21'))).toBe(first)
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

  it('preserves valid timeTenths and drops only the mode whose timeTenths is invalid', () => {
    const parsed = parseRecords({
      classic: entry(170, '2026-11-22', 473),
      blitz: entry(170, '2026-11-22', -1),
      zen: entry(170),
    })
    expect(parsed.classic?.timeTenths).toBe(473)
    expect(parsed.blitz).toBeUndefined()
    expect(parsed.zen?.timeTenths).toBeUndefined()
    expect(parseRecords({ classic: entry(170, '2026-11-22', 47.5) })).toEqual({})
    expect(parseRecords({ classic: entry(170, '2026-11-22', 65_536) })).toEqual({})
  })
})

describe('records storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('falls back to empty records when storage reads throw or hold malformed JSON', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('Access denied', 'SecurityError')
      },
    })
    expect(loadRecords()).toEqual({})
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('failed to load records')

    errorSpy.mockClear()
    vi.stubGlobal('localStorage', { getItem: () => '{not json' })
    expect(loadRecords()).toEqual({})
    expect(errorSpy).toHaveBeenCalledTimes(1)
  })

  it('logs without throwing when a record write hits full or blocked storage', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      },
    })
    expect(() => saveRecords({ classic: entry(120) })).not.toThrow()
    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.[0]).toBe('failed to save records')
  })

  it('rethrows unexpected storage errors instead of masking bugs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new TypeError('unexpected read')
      },
      setItem: () => {
        throw new TypeError('unexpected write')
      },
    })
    expect(() => loadRecords()).toThrow(TypeError)
    expect(() => saveRecords({ classic: entry(120) })).toThrow(TypeError)
  })
})

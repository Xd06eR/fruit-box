import { describe, expect, it } from 'vitest'

import { buildEndSummary } from './endSummary'

describe('buildEndSummary', () => {
  it('titles a timed full clear Perfect! and leads its chips with the elapsed time', () => {
    const summary = buildEndSummary(
      {
        applesCleared: 170,
        stuck: false,
        score: 170,
        seed: 'VMKSV9',
        timeLeft: 72_680,
        timeGranted: 120_000,
      },
      true,
      170,
    )
    expect(summary).toEqual({
      title: 'Perfect!',
      score: 170,
      totalCells: 170,
      chips: [
        { kind: 'time', label: 'Time 47.3s' },
        { kind: 'seed', label: 'VMKSV9' },
        { kind: 'best', label: 'New best!' },
      ],
    })
  })

  it('omits the time chip on a timed non-perfect ending', () => {
    const summary = buildEndSummary(
      {
        applesCleared: 62,
        stuck: false,
        score: 62,
        seed: 'VMKSV9',
        timeLeft: 0,
        timeGranted: 120_000,
      },
      false,
      170,
    )
    expect(summary.title).toBe('Game over')
    expect(summary.chips).toEqual([{ kind: 'seed', label: 'VMKSV9' }])
  })

  it('titles a stuck-ended board No moves left without a time chip', () => {
    const summary = buildEndSummary(
      {
        applesCleared: 118,
        stuck: true,
        score: 118,
        seed: null,
        timeLeft: 0,
        timeGranted: 120_000,
      },
      false,
      170,
    )
    expect(summary.title).toBe('No moves left')
    expect(summary.chips).toEqual([])
  })

  it('omits the time chip on an untimed Zen full clear', () => {
    const summary = buildEndSummary(
      {
        applesCleared: 170,
        stuck: false,
        score: 170,
        seed: 'VMKSV9',
        timeLeft: null,
        timeGranted: null,
      },
      false,
      170,
    )
    expect(summary).toEqual({
      title: 'Perfect!',
      score: 170,
      totalCells: 170,
      chips: [{ kind: 'seed', label: 'VMKSV9' }],
    })
  })

  it('derives Blitz elapsed time net of refunds and truncates to 0.1s', () => {
    const summary = buildEndSummary(
      {
        applesCleared: 170,
        stuck: false,
        score: 170,
        seed: null,
        timeLeft: 13_750,
        timeGranted: 61_000,
      },
      false,
      170,
    )
    expect(summary.chips).toEqual([{ kind: 'time', label: 'Time 47.2s' }])
  })

  it('omits New best! when the score is zero even if the record improved', () => {
    const summary = buildEndSummary(
      {
        applesCleared: 0,
        stuck: true,
        score: 0,
        seed: null,
        timeLeft: 120_000,
        timeGranted: 120_000,
      },
      true,
      170,
    )
    expect(summary.chips).toEqual([])
  })
})

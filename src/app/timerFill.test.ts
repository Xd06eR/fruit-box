import { describe, expect, it } from 'vitest'

import { createTimerFill } from './timerFill'

function makeTarget() {
  const writes: { name: string; value: string }[] = []
  return {
    writes,
    style: {
      setProperty(name: string, value: string): void {
        writes.push({ name, value })
      },
    },
  }
}

describe('createTimerFill', () => {
  it('writes the ratio as a unitless custom property for scale transforms', () => {
    const target = makeTarget()
    const setFill = createTimerFill(target)
    setFill(0.42)
    expect(target.writes).toEqual([{ name: '--fill', value: '0.42' }])
  })

  it('clamps out-of-range ratios to the 0..1 track bounds', () => {
    const target = makeTarget()
    const setFill = createTimerFill(target)
    setFill(-0.25)
    setFill(1.4)
    expect(target.writes).toEqual([
      { name: '--fill', value: '0' },
      { name: '--fill', value: '1' },
    ])
  })

  it('skips writes when the clamped ratio has not changed', () => {
    const target = makeTarget()
    const setFill = createTimerFill(target)
    setFill(0.5)
    setFill(0.5)
    setFill(-1)
    setFill(-0.1)
    expect(target.writes).toEqual([
      { name: '--fill', value: '0.5' },
      { name: '--fill', value: '0' },
    ])
  })

  it('stays safe when the board has no timer element (Zen)', () => {
    const setFill = createTimerFill(null)
    expect(() => setFill(0.5)).not.toThrow()
  })
})

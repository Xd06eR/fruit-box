import { describe, expect, it } from 'vitest'

import { sampleDirections, sampleThrow, sampleThrowParams, throwFlight } from './throw'

function xy(transform: unknown): { x: number; y: number } {
  const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(transform))
  if (m === null) throw new Error(`bad transform: ${String(transform)}`)
  return { x: Number(m[1]), y: Number(m[2]) }
}

function spin(transform: unknown): number {
  const m = /rotate\((-?[\d.]+)deg\)/.exec(String(transform))
  if (m === null) throw new Error(`bad transform: ${String(transform)}`)
  return Number(m[1])
}

describe('sampleDirections', () => {
  it('pairs directions opposite within a clear', () => {
    for (let trial = 0; trial < 50; trial++) {
      const two = sampleDirections(2)
      expect(two[0]).toBe(-two[1])
      const four = sampleDirections(4)
      expect(four[0]).toBe(-four[1])
      expect(four[2]).toBe(-four[3])
    }
  })

  it('draws each pair’s orientation independently', () => {
    // two draws, one per pair: 0.9 opens pair 1 rightward, 0.1 opens pair 2
    // leftward — a global-alternation implementation would ignore the second
    const seq = [0.9, 0.1]
    let i = 0
    expect(sampleDirections(4, () => seq[i++])).toEqual([1, -1, -1, 1])
  })

  it('gives the odd leftover a sign from {−1, 1}', () => {
    for (let trial = 0; trial < 50; trial++) {
      const three = sampleDirections(3)
      expect(three[0]).toBe(-three[1])
      expect([1, -1]).toContain(three[2])
      const one = sampleDirections(1)
      expect(one).toHaveLength(1)
      expect([1, -1]).toContain(one[0])
    }
  })
})

describe('sampleThrowParams', () => {
  it('links h and vy to one percentile; the width samples independently', () => {
    const lo = [0, 0.5]
    let i = 0
    expect(sampleThrowParams(() => lo[i++])).toEqual({ h: 0.5, vy: 250, w: 25.25 })
    const hi = [1, 1]
    i = 0
    expect(sampleThrowParams(() => hi[i++])).toEqual({ h: 150, vy: 600, w: 50 })
    const mid = [0.5, 0]
    i = 0
    expect(sampleThrowParams(() => mid[i++])).toEqual({ h: 75.25, vy: 425, w: 0.5 })
  })
})

describe('throwFlight', () => {
  it('rises to the sampled height, then falls under real gravity to the side exit', () => {
    // h=150, vy=600, w=50 on a 512×301 cloth from (256, 150), margin 45:
    // vx = min(√(2·2000·50), 600) = 447.21; tRise = 0.5s; side exit 301/447.21
    const { frames, duration } = throwFlight(256, 150, 512, 301, 45, 1, { h: 150, vy: 600, w: 50 })
    expect(frames).toHaveLength(13)
    expect(duration).toBeCloseTo(673.1, 0)
    expect(xy(frames[0].transform)).toEqual({ x: 0, y: 0 })
    const ys = frames.map((f) => xy(f.transform).y)
    expect(Math.min(...ys)).toBeCloseTo(-150, 0)
    const last = frames[frames.length - 1]
    expect(xy(last.transform).x).toBeCloseTo(301, 0)
    expect(xy(last.transform).y).toBeCloseTo(-120, 0)
    expect(spin(last.transform)).toBeCloseTo(101.7, 0)
  })

  it('caps the horizontal speed at the vertical launch speed (45° rule)', () => {
    // vx would be 447.21 from w=50 but vy=250 caps it; the apple exits the
    // bottom: tRise = 0.08s + fall √(2·206/2000) = 0.5338s
    const { frames, duration } = throwFlight(256, 150, 512, 301, 45, -1, { h: 10, vy: 250, w: 50 })
    expect(duration).toBeCloseTo(533.8, 0)
    const last = frames[frames.length - 1]
    expect(xy(last.transform).x).toBeCloseTo(-133.5, 0)
    expect(xy(last.transform).y).toBeCloseTo(196, 0)
    expect(spin(last.transform)).toBeCloseTo(-76, 0)
  })

  it('has no clamp: an edge-side clear exits at its physical time', () => {
    // side exit 47/447.21 = 0.1051s — no floor, no ceiling
    const { duration } = throwFlight(510, 150, 512, 301, 45, 1, { h: 150, vy: 600, w: 50 })
    expect(duration).toBeCloseTo(105.1, 0)
  })

  it('has no pop: no keyframe carries a scale', () => {
    const { frames } = throwFlight(256, 150, 512, 301, 45, 1, { h: 75, vy: 425, w: 25 })
    for (const f of frames) expect(String(f.transform)).not.toContain('scale')
  })

  it('scales distances to the cloth width while flight time stays invariant', () => {
    // the same sample on a doubled 1024×602 cloth from (512, 300), margin 90:
    // every distance doubles, every time is unchanged (speeds and gravity
    // scale with the cloth)
    const { frames, duration } = throwFlight(512, 300, 1024, 602, 90, 1, { h: 150, vy: 600, w: 50 })
    expect(duration).toBeCloseTo(673.1, 0)
    const ys = frames.map((f) => xy(f.transform).y)
    expect(Math.min(...ys)).toBeCloseTo(-300, 0)
    const last = frames[frames.length - 1]
    expect(xy(last.transform).x).toBeCloseTo(602, 0)
    expect(spin(last.transform)).toBeCloseTo(101.7, 0)
  })
})

describe('sampleThrow', () => {
  it('composes sampled params into a flight', () => {
    const { frames, duration } = sampleThrow(256, 150, 512, 301, 45, 1)
    expect(frames).toHaveLength(13)
    expect(duration).toBeGreaterThan(0)
    expect(xy(frames[0].transform)).toEqual({ x: 0, y: 0 })
  })
})

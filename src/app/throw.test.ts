import { describe, expect, it } from 'vitest'

import { sampleDirections, sampleThrow, sampleThrowParams, throwFlight } from './throw'

const seq = (values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]
}

// the (roll, within) rand pair that lands a banded percentile at exactly u
const atU = (u: number): number[] => {
  const lo = u < 1 / 3 ? 0 : u < 2 / 3 ? 1 / 3 : 2 / 3
  const roll = lo === 0 ? 0.1 : lo === 1 / 3 ? 0.5 : 0.9
  return [roll, (u - lo) * 3]
}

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
    const s = seq([0.9, 0.1])
    expect(sampleDirections(4, s)).toEqual([1, -1, -1, 1])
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
  it('samples banded 30/60/10 percentiles — three equal-width bands, uniform within', () => {
    // roll < 0.3 → low band, < 0.9 → mid, else top; the second draw spreads within
    expect(sampleThrowParams(seq([0.1, 0.5, 0.1, 0.5])).h).toBeCloseTo(0.5 + 149.5 / 6, 5) // u = 1/6
    expect(sampleThrowParams(seq([0.5, 0.5, 0.5, 0.5])).h).toBeCloseTo(75.25, 5) // u = 1/2
    expect(sampleThrowParams(seq([0.9, 0.5, 0.9, 0.5])).h).toBeCloseTo(0.5 + (149.5 * 5) / 6, 5) // u = 5/6
    // the selection thresholds themselves: exactly 0.3 is mid band, exactly
    // 0.9 is top, just below 0.3 is low
    expect(sampleThrowParams(seq([0.3, 0, 0.1, 0])).h).toBeCloseTo(0.5 + 149.5 / 3, 5) // u = 1/3
    expect(sampleThrowParams(seq([0.9, 0, 0.1, 0])).h).toBeCloseTo(0.5 + (149.5 * 2) / 3, 5) // u = 2/3
    expect(sampleThrowParams(seq([0.2999, 0, 0.1, 0])).h).toBeCloseTo(0.5, 3) // u ≈ 0
    expect(sampleThrowParams(seq([0.8999, 0, 0.1, 0])).h).toBeCloseTo(0.5 + 149.5 / 3, 5) // u = 1/3 — pins the upper threshold from below
  })

  it('drives h linearly and vy through the four-point ramp from one percentile (linked)', () => {
    const cases: [number, number, number][] = [
      // u, expected h, expected vy
      [0, 0.5, 200],
      [1 / 6, 25.42, 275],
      [1 / 3, 50.33, 350],
      [0.5, 75.25, 435],
      [2 / 3, 100.17, 520],
      [5 / 6, 125.08, 560],
      [1, 150, 600],
    ]
    for (const [u, h, vy] of cases) {
      const p = sampleThrowParams(seq([...atU(u), ...atU(0.5)]))
      expect(p.h).toBeCloseTo(h, 2)
      expect(p.vy).toBeCloseTo(vy, 5)
    }
  })

  it('maps the independent width draw through the vx ramp', () => {
    const cases: [number, number][] = [
      [0, 50],
      [1 / 3, 155],
      [0.5, 245],
      [2 / 3, 335],
      [1, 450],
    ]
    for (const [v, vx] of cases) {
      // u = 1 (vy 600) keeps the 45° cap out of the way
      const p = sampleThrowParams(seq([...atU(1), ...atU(v)]))
      expect(p.vx).toBeCloseTo(vx, 5)
    }
  })

  it('caps vx at vy (the 45° rule) and draws the two percentiles independently', () => {
    // u = 0 (vy 200) with v = 1 (vx would be 450): capped to 200
    const capped = sampleThrowParams(seq([...atU(0), ...atU(1)]))
    expect(capped.vy).toBe(200)
    expect(capped.vx).toBe(200)
    // u = 0.5 with v = 0: the width draw ignores the vertical percentile
    const independent = sampleThrowParams(seq([...atU(0.5), ...atU(0)]))
    expect(independent.h).toBeCloseTo(75.25, 5)
    expect(independent.vx).toBe(50)
  })
})

describe('throwFlight', () => {
  it('rises to the sampled height, then falls under real gravity to the side exit', () => {
    // h=150, vy=600, vx=447.21 on a 512×301 cloth from (256, 150), margin 45:
    // tRise = 0.5s; side exit 301/447.21 = 0.6731s
    const { frames, duration } = throwFlight(256, 150, 512, 301, 45, 1, { h: 150, vy: 600, vx: 447.2136 })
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

  it('exits the bottom edge under real gravity when the side is too far', () => {
    // h=10, vy=250, vx=250 from (256, 150): tRise = 0.08s + fall √(2·206/2000)
    // = 0.5338s; the side exit (301/250 = 1.204s) never arrives
    const { frames, duration } = throwFlight(256, 150, 512, 301, 45, -1, { h: 10, vy: 250, vx: 250 })
    expect(duration).toBeCloseTo(533.8, 0)
    const last = frames[frames.length - 1]
    expect(xy(last.transform).x).toBeCloseTo(-133.5, 0)
    expect(xy(last.transform).y).toBeCloseTo(196, 0)
    expect(spin(last.transform)).toBeCloseTo(-76, 0)
  })

  it('has no clamp: an edge-side clear exits at its physical time', () => {
    // side exit 47/447.21 = 0.1051s — no floor, no ceiling
    const { duration } = throwFlight(510, 150, 512, 301, 45, 1, { h: 150, vy: 600, vx: 447.2136 })
    expect(duration).toBeCloseTo(105.1, 0)
  })

  it('has no pop: no keyframe carries a scale', () => {
    const { frames } = throwFlight(256, 150, 512, 301, 45, 1, { h: 75, vy: 435, vx: 245 })
    for (const f of frames) expect(String(f.transform)).not.toContain('scale')
  })

  it('scales distances to the cloth width while flight time stays invariant', () => {
    // the same sample on a doubled 1024×602 cloth from (512, 300), margin 90:
    // every distance doubles, every time is unchanged (speeds and gravity
    // scale with the cloth)
    const { frames, duration } = throwFlight(512, 300, 1024, 602, 90, 1, { h: 150, vy: 600, vx: 447.2136 })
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

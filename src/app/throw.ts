// The throw model: one apple's two-phase flight off the cloth, as WAAPI
// keyframes — a scripted rise (apex height and launch speed are sampled
// primitives), then real gravity owns the fall. Shared by the board's clear
// animation and the Settings motion preview. Reference scale s = 1 at cloth
// width 512; the rationale lives in DESIGN.md §Motion.
const FALL_GRAVITY = 2000
const H_MIN = 0.5
const H_MAX = 150
// Both speeds ride four-point ramps over banded percentiles, linear between
// control points: vy at u = 0 / ⅓ / ⅔ / 1; vx at w = 0.5 / 17 / 33.5 / 50
// (the ramp reads w's position in its range).
const VY_POINTS = [200, 350, 520, 600] as const
const VX_POINTS = [50, 155, 335, 450] as const
// Spin follows a diminishing power curve anchored at 50 px/s, its direction
// matching the direction of travel.
const SPIN_BASE_DEG = 34
const SPIN_ANCHOR = 50
const SPIN_EXPONENT = 0.5

export interface ThrowSample {
  h: number
  vy: number
  vx: number
}

export interface ThrowFlight {
  frames: Keyframe[]
  duration: number
}

// Banded 30/60/10: three equal-width bands, uniform within each — the medium
// throw is the common case, the high extreme stays rare.
function bandedPercentile(rand: () => number): number {
  const roll = rand()
  const lo = roll < 0.3 ? 0 : roll < 0.9 ? 1 / 3 : 2 / 3
  return lo + rand() / 3
}

// A four-point control ramp over a percentile, linear between points.
function rampAt(t: number, points: readonly [number, number, number, number]): number {
  const [a, b, c, d] = points
  return t < 1 / 3 ? a + (b - a) * (t * 3) : t < 2 / 3 ? b + (c - b) * ((t - 1 / 3) * 3) : c + (d - c) * ((t - 2 / 3) * 3)
}

// One banded percentile drives h linearly and vy through its ramp (linked: a
// low throw is always gentle, a high one brisk); the width intent draws its
// own banded percentile and maps through the vx ramp. The 45° cap: vx may
// not exceed vy.
export function sampleThrowParams(rand: () => number = Math.random): ThrowSample {
  const u = bandedPercentile(rand)
  const v = bandedPercentile(rand)
  const vy = rampAt(u, VY_POINTS)
  return {
    h: H_MIN + u * (H_MAX - H_MIN),
    vy,
    vx: Math.min(rampAt(v, VX_POINTS), vy),
  }
}

// Directions pair up within one clear: one left, one right per pair, each
// pair's orientation drawn fresh; an odd leftover's direction is random.
export function sampleDirections(count: number, rand: () => number = Math.random): (1 | -1)[] {
  const dirs: (1 | -1)[] = []
  for (let i = 0; i < count; i++) {
    // even indices open a pair (or are the odd leftover): a fresh draw
    dirs.push(i % 2 === 0 ? (rand() < 0.5 ? -1 : 1) : dirs[i - 1] === 1 ? -1 : 1)
  }
  return dirs
}

// The flight from (x0, y0) inside a W×H cloth for one sampled throw: uniform
// deceleration vy → 0 over the rise (t_rise = 2h/vy), then constant gravity
// for the fall, until the apple exits the bounds (r = rotation-safe removal
// margin). Speeds and distances scale to scaleWidth (default the cloth
// width); the Settings showcase passes a reduced reference so its preview
// reads at near-real-game pace on a small stage.
export function throwFlight(
  x0: number,
  y0: number,
  W: number,
  H: number,
  r: number,
  dir: 1 | -1,
  sample: ThrowSample,
  scaleWidth = W,
): ThrowFlight {
  const s = scaleWidth / 512
  const g = FALL_GRAVITY * s
  const h = sample.h * s
  const vy = sample.vy * s
  const tRise = (2 * h) / vy
  const gRise = (vy * vy) / (2 * h)
  const vxRef = sample.vx
  const vx = vxRef * dir * s
  const rotTotal = dir * SPIN_BASE_DEG * Math.pow(vxRef / SPIN_ANCHOR, SPIN_EXPONENT)

  // flight time is pure physics: the first exit edge ends it, no clamp
  // (the vx ramp's floor keeps vx nonzero; the bottom exit always exists
  // under gravity)
  const tSide = vx > 0 ? (W + r - x0) / vx : (x0 + r) / -vx
  const tBottom = tRise + Math.sqrt((2 * (h + H + r - y0)) / g)
  const tExit = Math.min(tSide, tBottom)

  const duration = tExit * 1000
  const frames: Keyframe[] = []
  const steps = 12
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tExit
    const up = t <= tRise ? vy * t - 0.5 * gRise * t * t : h - 0.5 * g * (t - tRise) * (t - tRise)
    frames.push({
      transform: `translate(${vx * t}px, ${-up}px) rotate(${rotTotal * (i / steps)}deg)`,
      offset: i / steps,
    })
  }
  return { frames, duration }
}

// One apple's throw with fresh sampled params.
export function sampleThrow(
  x0: number,
  y0: number,
  W: number,
  H: number,
  r: number,
  dir: 1 | -1,
  scaleWidth = W,
): ThrowFlight {
  return throwFlight(x0, y0, W, H, r, dir, sampleThrowParams(), scaleWidth)
}

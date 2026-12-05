// The throw model: one apple's two-phase flight off the cloth, as WAAPI
// keyframes — a scripted rise (apex height and launch speed are independent
// primitives), then real gravity owns the fall. Shared by the board's clear
// animation and the Settings motion preview. Reference scale s = 1 at cloth
// width 512; the rationale lives in DESIGN.md §Motion.
const FALL_GRAVITY = 2000
const H_MIN = 0.5
const H_MAX = 150
const VY_MIN = 250
const VY_MAX = 600
const W_MIN = 0.5
const W_MAX = 50
// The 45° cap: horizontal speed may not exceed the vertical launch speed.
// Spin follows a diminishing power curve anchored at 50 px/s, its direction
// matching the direction of travel.
const SPIN_BASE_DEG = 34
const SPIN_ANCHOR = 50
const SPIN_EXPONENT = 0.5
// Flight time floor keeps an edge-side clear readable; the ceiling is a guard
// that real exits never reach.
const T_MIN = 0.35
const T_MAX = 4

export interface ThrowSample {
  h: number
  vy: number
  w: number
}

export interface ThrowFlight {
  frames: Keyframe[]
  duration: number
}

// One percentile drives both h and vy (linked sampling): a low throw is
// always gentle, a high one brisk — no twitchy high-speed hops or balloon
// slow climbs. The width samples independently.
export function sampleThrowParams(rand: () => number = Math.random): ThrowSample {
  const u = rand()
  return {
    h: H_MIN + u * (H_MAX - H_MIN),
    vy: VY_MIN + u * (VY_MAX - VY_MIN),
    w: W_MIN + rand() * (W_MAX - W_MIN),
  }
}

// Directions pair up within one clear: one left, one right per pair; an odd
// leftover's direction is random.
export function sampleDirections(count: number, rand: () => number = Math.random): (1 | -1)[] {
  const dirs: (1 | -1)[] = []
  for (let i = 0; i < count; i++) {
    const isOddLeftover = count % 2 === 1 && i === count - 1
    dirs.push(i > 0 && !isOddLeftover ? (dirs[i - 1] === 1 ? -1 : 1) : rand() < 0.5 ? -1 : 1)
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
  const vxRef = Math.min(Math.sqrt(2 * FALL_GRAVITY * sample.w), sample.vy)
  const vx = vxRef * dir * s
  const rotTotal = dir * SPIN_BASE_DEG * Math.pow(vxRef / SPIN_ANCHOR, SPIN_EXPONENT)

  let tExit = T_MAX
  if (vx > 0) tExit = Math.min(tExit, (W + r - x0) / vx)
  else if (vx < 0) tExit = Math.min(tExit, (x0 + r) / -vx)
  // bottom exit: fall from the apex under real gravity
  tExit = Math.min(tExit, tRise + Math.sqrt((2 * (h + H + r - y0)) / g))
  tExit = Math.max(T_MIN, tExit)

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

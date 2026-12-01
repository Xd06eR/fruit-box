// The throw model: one apple's pop + parabola off the cloth, as WAAPI keyframes.
// Shared by the board's clear animation and the Settings motion preview.
// Tuning at reference scale (s = 1); the rationale lives in DESIGN.md §Motion.
const THROW_GRAVITY = 2000
const VX_MIN = 50
const VX_MAX = 500
const VY_MIN = 100
const VY_MAX = 800
// Minimum launch angle 45°: tan(45°) = 1, so horizontal speed may not exceed vertical.
const MIN_LAUNCH_TAN = 1
const SPIN_BASE_DEG = 34
const SPIN_EXPONENT = 0.5
// Speed bands: three disjoint equal-width bands, 20% slow / 60% normal / 20% fast.
const BAND_COUNT = 3
const BAND_SLOW_EDGE = 0.2
const BAND_NORMAL_EDGE = 0.8
// The pop is a fixed-duration feedback beat, independent of flight time.
const POP_MS = 90

export interface ThrowFlight {
  frames: Keyframe[]
  duration: number
}

// Samples one throw from (x0, y0) inside a W×H cloth: launch speeds from the
// banded distribution, a fixed pop, then a true parabola until the apple exits
// the bounds (r = rotation-safe removal margin). Speeds scale to scaleWidth
// (default the cloth width); the Settings showcase passes a reduced reference
// so its preview reads at near-real-game pace on a small stage.
export function sampleThrow(
  x0: number,
  y0: number,
  W: number,
  H: number,
  r: number,
  scaleWidth = W,
): ThrowFlight {
  const s = scaleWidth / 512
  const g = THROW_GRAVITY * s

  // Every apple rises: vertical launch speed is uniform in [VY_MIN, VY_MAX],
  // never downward. Sampled first because it caps the horizontal speed.
  const vyMag = VY_MIN + Math.random() * (VY_MAX - VY_MIN)
  const vy = -vyMag * s
  // The 45° minimum launch angle forbids low+fast: a low arc caps vx at vy.
  const vxCap = Math.min(VX_MAX, Math.max(VX_MIN, vyMag / MIN_LAUNCH_TAN))
  // Three disjoint speed bands over [VX_MIN, vxCap]: 20% slow / 60% normal / 20% fast.
  const roll = Math.random()
  const band = (vxCap - VX_MIN) / BAND_COUNT
  const lo = roll < BAND_SLOW_EDGE ? VX_MIN : roll < BAND_NORMAL_EDGE ? VX_MIN + band : VX_MIN + 2 * band
  const vxBase = (lo + Math.random() * band) * (Math.random() < 0.5 ? -1 : 1)
  const vx = vxBase * s
  // Spin follows a diminishing power curve anchored at SPIN_BASE_DEG for the
  // slowest apple; its direction matches the direction of travel.
  const rotTotal = Math.sign(vxBase) * SPIN_BASE_DEG * Math.pow(Math.abs(vxBase) / VX_MIN, SPIN_EXPONENT)

  let tExit = 4
  if (vx > 0) tExit = Math.min(tExit, (W + r - x0) / vx)
  else if (vx < 0) tExit = Math.min(tExit, (x0 + r) / -vx)
  {
    const a = 0.5 * g
    const disc = vy * vy - 4 * a * (y0 - (H + r))
    if (disc > 0) {
      const t = (-vy + Math.sqrt(disc)) / (2 * a)
      if (t > 0) tExit = Math.min(tExit, t)
    }
  }
  tExit = Math.max(0.35, tExit)

  const duration = tExit * 1000
  // tExit is clamped to >= 0.35s, so the fixed pop always fits inside the flight.
  const popOff = POP_MS / duration
  const frames: Keyframe[] = [
    { transform: 'scale(1)', offset: 0 },
    { transform: 'scale(1.15)', offset: popOff, easing: 'ease-out' },
  ]
  const steps = 12
  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * tExit
    const x = vx * t
    const y = vy * t + 0.5 * g * t * t
    frames.push({
      transform: `translate(${x}px, ${y}px) rotate(${rotTotal * (i / steps)}deg) scale(1)`,
      offset: popOff + (1 - popOff) * (i / steps),
    })
  }
  return { frames, duration }
}

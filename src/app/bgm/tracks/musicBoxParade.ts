import {
  jitter,
  scheduleBass,
  scheduleBrush,
  scheduleHat,
  scheduleKick,
  scheduleLead,
  schedulePluck,
  scheduleShaker,
  scheduleSnare,
} from '../toolkit'
import type { BgmTrackMeta, ScheduleStep } from '../types'

export const meta: BgmTrackMeta = {
  id: 'music-box-parade',
  name: 'Music Box Parade',
  bpm: 132,
  beatsPerBar: 4,
  stepsPerBeat: 2,
  bars: 8,
  leadVoice: 'celesta',
}

const STEPS_PER_BAR = meta.beatsPerBar * meta.stepsPerBeat
const TOTAL_STEPS = meta.bars * STEPS_PER_BAR

// [midi, lengthInSteps] per 8th-note slot (null = rest)
const LEAD_PHRASES: ([number, number] | null)[][] = [
  [[72, 1], [77, 1], [81, 1], [79, 1], [77, 1], null, [79, 1], [81, 1]],
  [[77, 1], [76, 1], [74, 2], [69, 1], null, [72, 1], [74, 1]],
  [[74, 1], [77, 1], [79, 1], [77, 1], [74, 1], null, [77, 1], [79, 1]],
  [[79, 1], [77, 1], [79, 1], null, [77, 1], [76, 1], [74, 1], null],
  [[77, 1], [79, 1], [82, 1], [84, 1], [82, 1], null, [74, 1], [77, 1]],
  [[81, 1], [79, 1], [77, 2], [72, 1], null, [74, 1], [76, 1]],
  [[77, 1], [81, 1], [79, 1], [77, 1], [74, 1], null, [79, 1], [81, 1]],
  [[82, 1], [79, 1], [77, 1], [79, 1], [77, 1], [76, 1], [74, 1], [76, 1]],
]

const LEAD_STEPS: ({ midi: number; holdDur: number } | null)[] = LEAD_PHRASES.flatMap((phrase) => {
  const steps: ({ midi: number; holdDur: number } | null)[] = []
  for (const note of phrase) {
    if (!note) {
      steps.push(null)
      continue
    }
    const [midi, len] = note
    steps.push({ midi, holdDur: len * (60 / meta.bpm / meta.stepsPerBeat) - 0.025 })
    for (let i = 1; i < len; i++) steps.push(null)
  }
  return steps
})

const PLUCKS = [
  { downbeat: 53, beat3: 60, chordA: [57, 60, 67, 69], chordB: [57, 60, 67, 69] },
  { downbeat: 57, beat3: 60, chordA: [57, 60, 64, 69], chordB: [57, 60, 64, 69] },
  { downbeat: 62, beat3: 65, chordA: [62, 65, 67, 72], chordB: [62, 65, 67, 72] },
  { downbeat: 67, beat3: 67, chordA: [60, 65, 67, 72], chordB: [60, 64, 70, 74] },
  { downbeat: 65, beat3: 65, chordA: [62, 65, 67, 72], chordB: [62, 65, 67, 72] },
  { downbeat: 65, beat3: 60, chordA: [60, 65, 67, 69], chordB: [60, 65, 69, 72] },
  { downbeat: 58, beat3: 62, chordA: [58, 62, 65, 69], chordB: [58, 62, 65, 69] },
  { downbeat: 60, beat3: 67, chordA: [60, 67, 70, 74], chordB: [60, 64, 70, 74] },
]

const BASS_LINE: number[][] = [
  [41, 41, 48, 53, 41, 41, 48, 45],
  [50, 50, 45, 57, 50, 45, 48, 43],
  [46, 46, 41, 50, 46, 41, 45, 46],
  [48, 48, 43, 55, 48, 52, 48, 43],
  [46, 46, 41, 50, 46, 41, 50, 46],
  [45, 45, 48, 53, 45, 48, 50, 45],
  [43, 43, 50, 55, 43, 46, 50, 46],
  [48, 48, 43, 55, 48, 52, 48, 43],
]

const FOUR_ON_FLOOR_VEL: Record<number, number> = { 0: 0.086, 2: 0.070, 4: 0.078, 6: 0.070 }
const OFFBEAT_HAT_VEL: Record<number, number> = { 1: 0.024, 3: 0.026, 5: 0.024, 7: 0.026 }
const UPSTROKE_VEL: Record<number, number> = { 1: 1.05, 3: 1.15 }
const UPSTROKE_REST = new Set([13, 31])
const KICK_PUSH_BARS = new Set([1, 3, 5, 7])
const UPSTROKE_PANS = [-0.08, -0.01, 0.09]

const PLUCK_OPTS = {
  damping: 0.986,
  brightness: 2900,
  duration: 0.80,
  bodyF: 250,
  bodyCutoff: 4400,
  bodyDb: 1.5,
  hpCutoff: 180,
  rampMs: 7.0,
}

function folkUpstrum(ctx: Parameters<ScheduleStep>[0], chain: Parameters<ScheduleStep>[1], chord: number[], at: number, vel: number, seed: number): void {
  const top = chord.slice(-3)
  for (let i = 0; i < top.length; i++) {
    const t = Math.max(at, at + i * 0.0034 + jitter(seed * 13 + i) * 0.0006)
    schedulePluck(ctx, chain, top[i]!, t, 0.082 * vel * (0.90 + i * 0.07), {
      ...PLUCK_OPTS,
      damping: 0.991,
      brightness: 4200,
      duration: 1.00,
      bodyF: 265,
      bodyCutoff: 6000,
      bodyDb: 1.0,
      hpCutoff: 220,
      rampMs: 8.5,
      pan: UPSTROKE_PANS[i],
    })
  }
}

export const scheduleStep: ScheduleStep = (ctx, chain, noiseBuf, stepIndex, at, tune) => {
  const out = 1.04
  const chordsVol = tune.chords * out
  const melodyVol = tune.melody * out
  const bassVol = tune.bass * out
  const drumsVol = tune.drums * out

  const loopStep = ((stepIndex % TOTAL_STEPS) + TOTAL_STEPS) % TOTAL_STEPS
  const bar = Math.floor(loopStep / STEPS_PER_BAR) % meta.bars
  const slot = loopStep % STEPS_PER_BAR
  const stepDur = 60 / meta.bpm / meta.stepsPerBeat
  const humanAt = (seed: number, spread = 0.0015): number => Math.max(at, at + jitter(seed) * spread)

  if (drumsVol > 0) {
    if (slot in FOUR_ON_FLOOR_VEL) {
      const vel = bar === 0 && slot === 0 ? 0.060 : FOUR_ON_FLOOR_VEL[slot]!
      scheduleKick(ctx, noiseBuf, chain, at + 0.001, vel * drumsVol)
    } else if (slot === 7 && KICK_PUSH_BARS.has(bar)) {
      scheduleKick(ctx, noiseBuf, chain, at + 0.001, 0.042 * drumsVol)
    }

    if (slot === 2 || slot === 6) {
      scheduleSnare(ctx, noiseBuf, chain, at + 0.008, (slot === 2 ? 0.108 : 0.100) * drumsVol)
      scheduleBrush(ctx, noiseBuf, chain, at + 0.008, (slot === 2 ? 0.050 : 0.042) * drumsVol)
    } else if (slot === 7 && (bar === 3 || bar === 7)) {
      scheduleSnare(ctx, noiseBuf, chain, at + stepDur * 0.5 + 0.008, 0.058 * drumsVol)
    }

    if (slot % 2 === 1) {
      scheduleHat(ctx, noiseBuf, chain, at + 0.005, OFFBEAT_HAT_VEL[slot]! * drumsVol, false)
      scheduleShaker(ctx, noiseBuf, chain, at + 0.004, 0.018 * drumsVol, 0.16)
    } else {
      scheduleShaker(ctx, noiseBuf, chain, at + 0.004, 0.015 * drumsVol, 0.16)
    }
  }

  if (bassVol > 0) {
    const bassAt = at + 0.004 + (humanAt(loopStep * 11, 0.0006) - at)
    scheduleBass(ctx, chain, BASS_LINE[bar]![slot]!, bassAt, 0.138 * bassVol, {
      dur: 0.215,
      brightness: 1050,
      bodyCutoff: 1100,
      pluck: 0.14,
      pan: -0.06,
    })
  }

  if (chordsVol > 0) {
    const p = PLUCKS[bar]!
    const chord = slot >= 5 ? p.chordB : p.chordA
    if (slot === 0 && bar !== 0) {
      schedulePluck(ctx, chain, p.downbeat, at + 0.004, 0.080 * chordsVol, {
        ...PLUCK_OPTS,
        pan: -0.10,
      })
    } else if (slot === 4) {
      schedulePluck(ctx, chain, p.beat3, at + 0.004, 0.068 * chordsVol, {
        ...PLUCK_OPTS,
        pan: -0.08,
      })
    } else if (slot in UPSTROKE_VEL && !UPSTROKE_REST.has(loopStep)) {
      folkUpstrum(ctx, chain, chord, at + 0.007, UPSTROKE_VEL[slot]! * chordsVol, loopStep)
    } else if ((slot === 5 || slot === 7) && !(slot === 7 && bar === 3)) {
      const pair = chord.slice(-2)
      const pairVel = (slot === 5 ? (bar === 3 || bar === 7 ? 1.00 : 0.90) : bar === 7 ? 1.00 : 0.94) * chordsVol
      for (let i = 0; i < pair.length; i++) {
        schedulePluck(ctx, chain, pair[i]!, at + 0.004 + i * 0.0034, 0.066 * pairVel, {
          ...PLUCK_OPTS,
          damping: 0.991,
          brightness: 4400,
          duration: 1.00,
          bodyF: 265,
          bodyCutoff: 6200,
          bodyDb: 1.0,
          hpCutoff: 240,
          rampMs: 8.0,
          pan: i === 0 ? -0.12 : 0.08,
        })
      }
    }
  }

  if (melodyVol > 0) {
    const note = LEAD_STEPS[loopStep]
    if (note) {
      const leadAt = slot % 2 === 1 ? at + 0.020 : at + 0.014
      scheduleLead(ctx, chain, noiseBuf, note.midi, leadAt, note.holdDur, 0.978 * melodyVol, meta.leadVoice)
    }
  }
}

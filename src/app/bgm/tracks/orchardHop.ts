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
  id: 'orchard-hop',
  name: 'Orchard Hop',
  bpm: 130,
  beatsPerBar: 4,
  stepsPerBeat: 2,
  bars: 8,
  leadVoice: 'flute',
}

const STEPS_PER_BAR = meta.beatsPerBar * meta.stepsPerBeat
const TOTAL_STEPS = meta.bars * STEPS_PER_BAR
const SIXTEENTH_DUR = 60 / meta.bpm / meta.stepsPerBeat * 0.5

const CHORD_BASE = 3.10
const BASS_BASE = 0.139
const DRUM_BASE = 0.98
const LEAD_BASE = 0.440

const CHORDS: Record<string, number[]> = {
  Fmaj9: [64, 67, 72],
  Am9: [64, 67, 71],
  Dm9: [64, 69, 72],
  Gm9: [62, 65, 69],
  C13: [64, 67, 70],
  Bbmaj9: [65, 69, 74],
}

const BAR_CHORDS: string[][] = [
  ['Fmaj9'],
  ['Am9'],
  ['Dm9'],
  ['Gm9', 'C13'],
  ['Fmaj9'],
  ['Bbmaj9'],
  ['Gm9'],
  ['C13'],
]

const DOWN_CHOPS: [number, number][] = [
  [0, 0.72],
  [2, 0.58],
  [4, 0.74],
  [6, 0.56],
]

const UP_CHOPS: [number, number][] = [
  [1, 0.55],
  [3, 0.95],
  [5, 0.60],
  [7, 0.98],
]

const BASS_LINE: { notes: number[]; accents: number[] }[] = [
  { notes: [41, 53, 48, 53, 41, 53, 45, 43], accents: [0.92, 0.76, 0.92, 0.76, 0.96, 0.76, 0.84, 0.78] },
  { notes: [45, 57, 52, 57, 45, 57, 48, 48], accents: [0.96, 0.76, 0.90, 0.76, 0.94, 0.76, 0.84, 0.82] },
  { notes: [50, 57, 45, 57, 50, 53, 45, 43], accents: [0.96, 0.76, 0.90, 0.76, 0.94, 0.76, 0.84, 0.80] },
  { notes: [43, 55, 50, 55, 48, 55, 48, 40], accents: [0.96, 0.76, 0.90, 0.76, 0.96, 0.76, 0.84, 0.82] },
  { notes: [41, 53, 48, 53, 41, 53, 45, 45], accents: [0.96, 0.76, 0.90, 0.76, 0.96, 0.76, 0.84, 0.82] },
  { notes: [46, 58, 53, 58, 46, 58, 45, 43], accents: [0.96, 0.76, 0.90, 0.76, 0.94, 0.76, 0.84, 0.80] },
  { notes: [43, 55, 50, 55, 43, 55, 46, 47], accents: [0.96, 0.76, 0.90, 0.76, 0.94, 0.76, 0.84, 0.82] },
  { notes: [48, 55, 43, 55, 48, 55, 45, 43], accents: [0.96, 0.76, 0.90, 0.76, 0.96, 0.76, 0.84, 0.64] },
]

// [bar, eighth slot 0..7, midi, holdSec, vel]
const FLUTE_MELODY: [number, number, number, number, number][] = [
  [0, 0, 72, 0.20, 0.98],
  [0, 2, 77, 0.20, 1.00],
  [0, 3, 76, 0.18, 0.94],
  [0, 4, 69, 0.22, 0.94],
  [0, 6, 72, 0.18, 0.94],
  [0, 7, 74, 0.20, 0.98],
  [1, 0, 76, 0.24, 0.98],
  [1, 2, 79, 0.22, 1.00],
  [1, 4, 76, 0.20, 0.92],
  [1, 5, 74, 0.18, 0.88],
  [1, 6, 72, 0.20, 0.90],
  [1, 7, 69, 0.22, 0.88],
  [2, 0, 74, 0.24, 0.96],
  [2, 2, 77, 0.20, 0.96],
  [2, 3, 79, 0.22, 1.00],
  [2, 4, 77, 0.20, 0.94],
  [2, 6, 76, 0.18, 0.90],
  [2, 7, 74, 0.20, 0.90],
  [3, 0, 74, 0.22, 0.94],
  [3, 2, 70, 0.20, 0.90],
  [3, 4, 72, 0.20, 0.92],
  [3, 5, 74, 0.18, 0.90],
  [3, 6, 76, 0.18, 0.94],
  [3, 7, 78, 0.22, 0.96],
  [4, 0, 79, 0.24, 1.00],
  [4, 2, 77, 0.20, 0.94],
  [4, 4, 72, 0.20, 0.90],
  [4, 5, 76, 0.18, 0.92],
  [4, 6, 77, 0.18, 0.92],
  [4, 7, 78, 0.20, 0.96],
  [5, 0, 79, 0.26, 1.02],
  [5, 2, 77, 0.20, 0.94],
  [5, 3, 74, 0.18, 0.88],
  [5, 4, 77, 0.20, 0.94],
  [5, 6, 78, 0.20, 0.96],
  [5, 7, 77, 0.20, 0.92],
  [6, 0, 74, 0.24, 0.98],
  [6, 2, 78, 0.20, 1.00],
  [6, 3, 77, 0.18, 0.94],
  [6, 4, 74, 0.20, 0.94],
  [6, 6, 72, 0.18, 0.92],
  [6, 7, 70, 0.20, 0.92],
  [7, 0, 72, 0.22, 0.92],
  [7, 2, 76, 0.20, 0.94],
  [7, 4, 74, 0.18, 0.90],
  [7, 5, 72, 0.18, 0.88],
  [7, 6, 70, 0.18, 0.82],
  [7, 7, 76, 0.24, 0.86],
]

const MELODY_BY_BAR: [number, number, number, number][][] = [[], [], [], [], [], [], [], []]
for (const [bar, slot, midi, holdSec, vel] of FLUTE_MELODY) {
  MELODY_BY_BAR[bar]!.push([slot, midi, holdSec, vel])
}

const COMP_PANS = [-0.10, 0.02, 0.14]

function compDown(ctx: Parameters<ScheduleStep>[0], chain: Parameters<ScheduleStep>[1], chord: number[], at: number, vel: number, stepIndex: number): void {
  if (vel <= 0) return
  for (let i = 0; i < chord.length; i++) {
    const t = at + i * (0.009 + jitter(stepIndex * 19 + i) * 0.0007)
    schedulePluck(ctx, chain, chord[i]!, t, 0.048 * vel, {
      damping: 0.974,
      brightness: 4200,
      duration: 0.45,
      bodyF: 290,
      bodyCutoff: 5800,
      bodyDb: 1.0,
      hpCutoff: 250,
      rampMs: 6.5,
      pan: COMP_PANS[i],
    })
  }
}

function compUp(ctx: Parameters<ScheduleStep>[0], chain: Parameters<ScheduleStep>[1], chord: number[], at: number, vel: number, stepIndex: number): void {
  if (vel <= 0) return
  for (let i = chord.length - 1; i >= 0; i--) {
    const t = at + (chord.length - 1 - i) * (0.0038 + jitter(stepIndex * 23 + i) * 0.0005)
    schedulePluck(ctx, chain, chord[i]!, t, 0.044 * vel * (0.94 + i * 0.05), {
      damping: 0.952,
      brightness: 4400,
      duration: 0.28,
      bodyF: 300,
      bodyCutoff: 6200,
      bodyDb: 0.8,
      hpCutoff: 250,
      rampMs: 4,
      pan: COMP_PANS[i],
    })
  }
}

export const scheduleStep: ScheduleStep = (ctx, chain, noiseBuf, stepIndex, at, tune) => {
  const loopStep = ((stepIndex % TOTAL_STEPS) + TOTAL_STEPS) % TOTAL_STEPS
  const bar = Math.floor(loopStep / STEPS_PER_BAR) % meta.bars
  const slot = loopStep % STEPS_PER_BAR
  const chordsVol = tune.chords * CHORD_BASE
  const bassVol = tune.bass * BASS_BASE
  const drumsVol = tune.drums * DRUM_BASE
  const melodyVol = tune.melody * LEAD_BASE

  const names = BAR_CHORDS[bar]!
  const chord = CHORDS[names[slot >= 4 ? names.length - 1 : 0]!]!

  if (chordsVol > 0) {
    const human = jitter(loopStep * 13 + 5) * 0.04
    if (slot % 2 === 0) {
      for (const [s, vel] of DOWN_CHOPS) {
        if (s === slot) {
          const ease = bar === 7 && s === 6 ? 0.85 : 1.0
          compDown(ctx, chain, chord, at + 0.004, vel * ease * (1 + human) * chordsVol, loopStep)
        }
      }
    } else {
      for (const [s, vel] of UP_CHOPS) {
        if (s === slot) {
          const ease = bar === 7 && s === 7 ? 0.72 : 1.0
          compUp(ctx, chain, chord, at + 0.004, vel * ease * (1 + human) * chordsVol, loopStep)
        }
      }
    }
  }

  if (bassVol > 0) {
    const { notes, accents } = BASS_LINE[bar]!
    const human = jitter(loopStep * 29 + 11) * 0.03
    scheduleBass(ctx, chain, notes[slot]!, at + 0.004, bassVol * accents[slot]! * (1 + human), {
      dur: slot % 2 === 0 ? 0.22 : 0.18,
      pluck: 0.16,
      brightness: 1100,
      bodyCutoff: 1200,
      pan: -0.08,
    })
  }

  if (drumsVol > 0) {
    if (slot % 2 === 0) {
      const beat = slot >> 1
      const kickVel = beat === 0 ? (bar === 0 ? 0.134 : 0.150) : beat === 2 ? 0.128 : 0.112
      scheduleKick(ctx, noiseBuf, chain, at + 0.002, kickVel * drumsVol)
    }
    if (slot === 7 && bar % 2 === 1) {
      scheduleKick(ctx, noiseBuf, chain, at + 0.003, (bar === 7 ? 0.075 : 0.096) * drumsVol)
    }

    if (slot % 2 === 1) {
      const hatVel = slot === 7 ? 0.026 : 0.024
      scheduleHat(ctx, noiseBuf, chain, at + 0.003, hatVel * drumsVol, false)
    }

    const shakeVel = slot % 2 === 0 ? 0.018 : 0.013
    scheduleShaker(ctx, noiseBuf, chain, at + 0.003, shakeVel * drumsVol, 0.16)

    if (slot === 2 || slot === 6) {
      const snareVel = slot === 2 ? 0.135 : 0.145
      scheduleSnare(ctx, noiseBuf, chain, at + 0.003, snareVel * drumsVol)
      scheduleBrush(ctx, noiseBuf, chain, at + 0.005, 0.045 * drumsVol)
    }
    if ((bar === 3 || bar === 7) && slot === 7) {
      scheduleSnare(ctx, noiseBuf, chain, at + SIXTEENTH_DUR, 0.075 * drumsVol)
    }
  }

  if (melodyVol > 0) {
    for (const [s, midi, holdSec, vel] of MELODY_BY_BAR[bar] ?? []) {
      if (s === slot) {
        const human = jitter(loopStep * 37 + 3) * 0.04
        scheduleLead(ctx, chain, noiseBuf, midi, at + 0.005, holdSec, melodyVol * vel * (1 + human), 'flute')
      }
    }
  }
}

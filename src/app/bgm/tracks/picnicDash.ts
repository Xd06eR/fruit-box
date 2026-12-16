import {
  scheduleBass,
  scheduleHat,
  scheduleKick,
  scheduleLead,
  schedulePluck,
  scheduleShaker,
  scheduleSnare,
  scheduleStrum,
  scheduleUpStrum,
} from '../toolkit'
import type { BgmTrackMeta, ScheduleStep } from '../types'

export const meta: BgmTrackMeta = {
  id: 'picnic-dash',
  name: 'Sunny Picnic',
  bpm: 134,
  beatsPerBar: 4,
  stepsPerBeat: 2,
  bars: 12,
  leadVoice: 'flute',
}

const STEPS_PER_BAR = meta.beatsPerBar * meta.stepsPerBeat
const TOTAL_STEPS = meta.bars * STEPS_PER_BAR

const CHORDS: Record<string, number[]> = {
  G6: [59, 62, 67, 71],
  DFsharp: [57, 62, 66, 69],
  Em7: [59, 62, 64, 67],
  Cmaj9: [59, 60, 64, 67],
  Am7: [57, 60, 64, 67],
  D6: [57, 62, 66, 69],
  D7sus: [57, 62, 67, 72],
}

const BAR_CHORDS = [
  'G6', 'DFsharp', 'Em7', 'Cmaj9',
  'G6', 'DFsharp', 'Em7', 'Cmaj9',
  'Cmaj9', 'G6', 'Am7', 'D6',
]

// [stepInBar (0..7), midi, lengthInEighths]
const MELODY: [number, number, number][][] = [
  [[1, 79, 1], [2, 81, 1], [3, 83, 1], [4, 86, 2], [6, 83, 1], [7, 81, 1]],
  [[0, 78, 2], [3, 76, 1], [4, 74, 2], [6, 76, 1], [7, 78, 1]],
  [[1, 76, 1], [2, 79, 1], [3, 83, 1], [4, 86, 2], [6, 83, 1], [7, 81, 1]],
  [[0, 84, 2], [3, 83, 1], [4, 81, 2], [6, 79, 1]],
  [[1, 71, 1], [2, 74, 1], [3, 79, 1], [4, 81, 2], [6, 83, 1], [7, 86, 1]],
  [[0, 86, 2], [3, 85, 1], [4, 81, 2], [6, 78, 1], [7, 81, 1]],
  [[0, 83, 1], [1, 81, 1], [2, 79, 2], [5, 78, 1], [6, 76, 2]],
  [[0, 79, 2], [3, 81, 1], [4, 78, 2], [6, 76, 1], [7, 78, 1]],
  [[0, 79, 1], [1, 81, 1], [2, 84, 2], [4, 88, 2], [6, 86, 1], [7, 84, 1]],
  [[0, 83, 2], [3, 81, 1], [4, 79, 2], [6, 81, 1], [7, 83, 1]],
  [[0, 84, 2], [3, 83, 1], [4, 81, 2], [6, 79, 1], [7, 81, 1]],
  [[0, 78, 2], [3, 81, 1], [4, 84, 2], [6, 76, 1], [7, 78, 1]],
]

// [stepInBar, midi] — pumping eighth-note dance bass: root–fifth–octave bounces with bar-end walk-ups.
const BASS: [number, number][][] = [
  [[0, 43], [1, 50], [2, 47], [3, 50], [4, 43], [5, 47], [6, 50], [7, 52]],
  [[0, 42], [1, 49], [2, 45], [3, 49], [4, 42], [5, 45], [6, 49], [7, 50]],
  [[0, 40], [1, 47], [2, 43], [3, 47], [4, 40], [5, 43], [6, 47], [7, 50]],
  [[0, 48], [1, 43], [2, 52], [3, 43], [4, 48], [5, 52], [6, 50], [7, 47]],
  [[0, 43], [1, 50], [2, 47], [3, 50], [4, 43], [5, 47], [6, 50], [7, 52]],
  [[0, 42], [1, 49], [2, 45], [3, 49], [4, 42], [5, 45], [6, 49], [7, 50]],
  [[0, 40], [1, 47], [2, 43], [3, 47], [4, 40], [5, 43], [6, 47], [7, 50]],
  [[0, 48], [1, 43], [2, 52], [3, 43], [4, 48], [5, 52], [6, 50], [7, 45]],
  [[0, 48], [1, 43], [2, 52], [3, 43], [4, 48], [5, 52], [6, 55], [7, 52]],
  [[0, 47], [1, 43], [2, 50], [3, 43], [4, 47], [5, 50], [6, 55], [7, 52]],
  [[0, 45], [1, 52], [2, 48], [3, 52], [4, 45], [5, 48], [6, 50], [7, 48]],
  [[0, 50], [1, 45], [2, 54], [3, 45], [4, 48], [5, 45], [6, 50], [7, 52]],
]

export const scheduleStep: ScheduleStep = (ctx, chain, noiseBuf, stepIndex, at, tune) => {
  const loopStep = ((stepIndex % TOTAL_STEPS) + TOTAL_STEPS) % TOTAL_STEPS
  const bar = Math.floor(loopStep / STEPS_PER_BAR) % meta.bars
  const s = loopStep % STEPS_PER_BAR
  const stepDur = 60 / meta.bpm / meta.stepsPerBeat
  const chordName = (bar === 7 || bar === 11) && s >= 4 ? (bar === 7 ? 'D6' : 'D7sus') : BAR_CHORDS[bar]!
  const chord = CHORDS[chordName]!
  const out = 0.87

  if (s === 0) {
    scheduleStrum(ctx, chain, chord, at + 0.003, 1.55 * out * tune.chords, 0.32, loopStep)
  } else if (s === 2) {
    scheduleStrum(ctx, chain, chord, at + 0.003, 1.05 * out * tune.chords, 0.18, loopStep)
  } else if (s === 4) {
    scheduleStrum(ctx, chain, chord, at + 0.003, 1.30 * out * tune.chords, 0.24, loopStep)
  } else if (s === 6) {
    schedulePluck(ctx, chain, chord[2]!, at + 0.004, 0.052 * out * tune.chords, {
      damping: 0.978,
      brightness: 2300,
      duration: 0.55,
      bodyF: 250,
      bodyCutoff: 3400,
      hpCutoff: 180,
      rampMs: 4.5,
      pan: -0.10,
    })
  } else {
    scheduleUpStrum(ctx, chain, chord, at + 0.004, (s === 7 ? 1.45 : 1.25) * out * tune.chords, loopStep)
  }

  for (const [bs, midi] of BASS[bar]!) {
    if (bs === s) {
      scheduleBass(ctx, chain, midi, at + 0.006, 0.135 * out * tune.bass * (s % 2 === 0 ? 1.0 : 0.86), { dur: 0.205, pluck: 0.22 })
    }
  }

  for (const [ms, midi, len] of MELODY[bar]!) {
    if (ms === s) {
      scheduleLead(ctx, chain, noiseBuf, midi, at + 0.004, len * stepDur * 0.90, 0.405 * out * tune.melody, 'flute')
    }
  }

  if (s === 0) scheduleKick(ctx, noiseBuf, chain, at, 0.215 * out * tune.drums)
  else if (s === 2 || s === 4 || s === 6) scheduleKick(ctx, noiseBuf, chain, at, 0.165 * out * tune.drums)
  else if (s === 7 && bar % 2 === 1) scheduleKick(ctx, noiseBuf, chain, at, 0.115 * out * tune.drums)

  if (s === 2 || s === 6) scheduleSnare(ctx, noiseBuf, chain, at + 0.002, 0.105 * out * tune.drums)
  if ((bar === 3 || bar === 7 || bar === 11) && s === 7) {
    scheduleSnare(ctx, noiseBuf, chain, at + stepDur * 0.5, 0.055 * out * tune.drums)
  }

  if (s % 2 === 1) {
    scheduleHat(ctx, noiseBuf, chain, at + 0.002, 0.030 * out * tune.drums, true)
  } else {
    scheduleHat(ctx, noiseBuf, chain, at, 0.010 * out * tune.drums)
  }
  if (bar % 4 === 3 && s === 7) {
    scheduleHat(ctx, noiseBuf, chain, at + stepDur * 0.5, 0.009 * out * tune.drums)
  }
  scheduleShaker(ctx, noiseBuf, chain, at + 0.001, (s % 2 === 0 ? 0.018 : 0.013) * out * tune.drums, s % 4 === 0 ? -0.16 : 0.16)
}

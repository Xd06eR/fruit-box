import type { BgmTrackId } from '../bgmTracks'

export interface BgmChain {
  dry: AudioNode
  guitarSend: AudioNode
  leadSend: AudioNode
  bassSend: AudioNode
  drumSend: AudioNode
}

export interface BgmTune {
  tone: number
  drums: number
  melody: number
  bass: number
  chords: number
  room: number
}

export const DEFAULT_BGM_TUNE: BgmTune = {
  tone: 11000,
  drums: 1.0,
  melody: 1.0,
  bass: 1.0,
  chords: 1.0,
  room: 0.28,
}

export type LeadVoice = 'flute' | 'celesta'

export interface BgmTrackMeta {
  id: BgmTrackId
  name: string
  bpm: number
  beatsPerBar: number
  stepsPerBeat: number
  bars: number
  leadVoice: LeadVoice
}

export type ScheduleStep = (
  ctx: BaseAudioContext,
  chain: BgmChain,
  noiseBuf: AudioBuffer,
  stepIndex: number,
  at: number,
  tune: BgmTune,
) => void

export interface BgmTrackModule {
  meta: BgmTrackMeta
  scheduleStep: ScheduleStep
}

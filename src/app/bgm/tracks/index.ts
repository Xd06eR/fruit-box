import type { BgmTrackId } from '../../bgmTracks'
import type { BgmTrackModule } from '../types'
import * as musicBoxParade from './musicBoxParade'
import * as orchardHop from './orchardHop'
import * as picnicDash from './picnicDash'

export const BGM_TRACK_MODULES: Record<BgmTrackId, BgmTrackModule> = {
  'picnic-dash': picnicDash,
  'orchard-hop': orchardHop,
  'music-box-parade': musicBoxParade,
}

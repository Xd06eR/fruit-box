export const BGM_TRACKS = [
  { id: 'picnic-dash', label: 'Sunny Picnic', hint: 'Warm and sunny folk' },
  { id: 'orchard-hop', label: 'Orchard Hop', hint: 'Bouncy and playful' },
  { id: 'music-box-parade', label: 'Music Box Parade', hint: 'Twinkling toy bells' },
] as const

export type BgmTrackId = (typeof BGM_TRACKS)[number]['id']

export const DEFAULT_BGM_TRACK: BgmTrackId = 'picnic-dash'

export function isBgmTrackId(value: unknown): value is BgmTrackId {
  return typeof value === 'string' && BGM_TRACKS.some((track) => track.id === value)
}

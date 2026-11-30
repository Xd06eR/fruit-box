import { BALOO2_EXTRABOLD_TTF } from './baloo2ExtraBold.js'
import { NUNITO_EXTRABOLD_TTF } from './nunitoExtraBold.js'

export interface OgFont {
  name: string
  data: ArrayBuffer
  weight: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900
  style: 'normal' | 'italic'
}

function decodeBase64(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

let cached: OgFont[] | null = null

// The card uses Nunito at 800/900 and Baloo 2 at 800 (wordmark, big score);
// each bundled file is registered for exactly the weights the design uses.
export function loadFonts(): OgFont[] {
  cached ??= [
    ...[800, 900].map((weight) => ({
      name: 'Nunito',
      data: decodeBase64(NUNITO_EXTRABOLD_TTF),
      weight: weight as OgFont['weight'],
      style: 'normal' as const,
    })),
    {
      name: 'Baloo 2',
      data: decodeBase64(BALOO2_EXTRABOLD_TTF),
      weight: 800 as const,
      style: 'normal' as const,
    },
  ]
  return cached
}

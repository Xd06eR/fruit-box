import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import type { SharePayload } from '../src/features/records'

import { appleSvgImage, buildCardElement, OG_HEIGHT, OG_WIDTH, setAppleRasterizer } from './ogCard.js'
import { loadFonts } from './ogFonts.js'

// Loaded through Node's own require: satori's CJS build has a namespace-like
// module.exports ({ default, init }) that bundler ESM interop double-wraps.
const require = createRequire(import.meta.url)
type SatoriStandalone = typeof import('satori/standalone')
const satoriRequired = require('satori/standalone') as SatoriStandalone & {
  default: SatoriStandalone['default'] | SatoriStandalone
}
const satoriRender = (
  typeof satoriRequired.default === 'function'
    ? satoriRequired.default
    : (satoriRequired as unknown as { default: { default: SatoriStandalone['default'] } }).default.default
) as SatoriStandalone['default']
const initSatori = satoriRequired.init
const resvgWasm = require('@resvg/resvg-wasm') as typeof import('@resvg/resvg-wasm')

const YOGA_WASM_PATH = require.resolve('satori/yoga.wasm')
const RESVG_WASM_PATH = require.resolve('@resvg/resvg-wasm/index_bg.wasm')

let renderReady: Promise<void> | null = null

// Both wasm files resolve through their packages' export maps so bundlers
// (Vercel's build, local verification) trace them as ordinary assets.
function ensureRenderStack(): Promise<void> {
  renderReady ??= Promise.all([
    initSatori(readFileSync(YOGA_WASM_PATH)),
    resvgWasm.initWasm(readFileSync(RESVG_WASM_PATH)),
  ]).then(() => {
    // apples are rasterized once per size and reused as PNG data URIs;
    // resvg parses a nested SVG per <image> otherwise, which is ~4x slower
    setAppleRasterizer((sizePx) => {
      const png = new resvgWasm.Resvg(appleSvgImage(sizePx)).render().asPng()
      return `data:image/png;base64,${Buffer.from(png).toString('base64')}`
    })
  })
  // A failed init must not poison every later request in this instance.
  renderReady.catch(() => {
    renderReady = null
  })
  return renderReady
}

export async function renderCardImage(payload: SharePayload | null): Promise<Response> {
  await ensureRenderStack()
  const svg = await satoriRender(buildCardElement(payload), {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: loadFonts(),
  })
  const png = new resvgWasm.Resvg(svg).render().asPng()
  return new Response(png as Uint8Array<ArrayBuffer>, {
    headers: {
      'content-type': 'image/png',
      // Per-code URLs are deterministic, but keep the TTL bounded so a card
      // redesign is not pinned for a year on links shared before it.
      'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
    },
  })
}

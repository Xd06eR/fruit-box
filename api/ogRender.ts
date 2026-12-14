import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import * as resvgWasm from '@resvg/resvg-wasm'
import satoriRender, { init as initSatori } from 'satori/standalone'

import type { SharePayload } from '../src/features/records/shareCode.js'

import { appleSvgImage, buildCardElement, OG_HEIGHT, OG_WIDTH, setAppleRasterizer } from './ogCard.js'
import { loadFonts } from './ogFonts.js'

// Package imports must stay static: Vercel's file tracing ignores
// createRequire, and an untraced dependency only fails at cold start. The
// wasm binaries are untraceable by nature, so vercel.json includeFiles
// force-includes them and createRequire remains only to resolve their paths.
const require = createRequire(import.meta.url)
const YOGA_WASM_PATH = require.resolve('satori/yoga.wasm')
const RESVG_WASM_PATH = require.resolve('@resvg/resvg-wasm/index_bg.wasm')

let renderReady: Promise<void> | null = null

// Both wasm files resolve through their packages' export maps so bundlers
// (Vercel's build, local verification) trace them as ordinary assets.
// Apples (with their body shadow and digit baked in) are rasterized once per
// size, digit, and scale and reused as PNG data URIs; resvg parses a nested
// SVG per <image> otherwise, which is ~4x slower.
function rasterizeApplePng(sizePx: number, digit: string, hero: boolean): string {
  const png = new resvgWasm.Resvg(appleSvgImage(sizePx, digit, hero)).render().asPng()
  return `data:image/png;base64,${Buffer.from(png).toString('base64')}`
}

function ensureRenderStack(): Promise<void> {
  renderReady ??= Promise.all([
    initSatori(readFileSync(YOGA_WASM_PATH)),
    resvgWasm.initWasm(readFileSync(RESVG_WASM_PATH)),
  ]).then(() => undefined)
  // A failed init must not poison every later request in this instance.
  renderReady.catch(() => {
    renderReady = null
  })
  // Idempotent (stable reference): re-installs the rasterizer if it was reset
  // after wasm init without clearing the warm apple cache on normal requests.
  setAppleRasterizer(rasterizeApplePng)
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

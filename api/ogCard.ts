import { createElement as h, type ReactElement } from 'react'

import type { SharePayload } from '../src/features/records'

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

const PANEL_W = 340
const FRAME_PAD = 12
const REGION_PAD = 32
// plain-cloth margin between the grid and the wooden frame, like the game board
const CLOTH_PAD = 10

const CREAM = '#fff9ec'
const INK = '#5b3a1e'
const WOOD_HI = '#c68b52'
const WOOD = '#8f5a2b'
const WOOD_LO = '#6f421d'
const WOOD_LINE = '#5c3617'
const MUTED = '#96774f'
const MINT = '#f2f9e3'

const BODY_FONT = 'Nunito'
const DISPLAY_FONT = 'Baloo 2'

// The DOM board's isolated-square gingham tile (square:gap = 3:1), embedded as
// a background image so the cloth costs one element instead of thousands.
const GINGHAM_TILE = `data:image/svg+xml;base64,${btoa(
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="12" height="12" fill="rgba(150,200,105,0.22)"/></svg>`,
)}`

const MODE_LABEL: Record<string, string> = {
  classic: 'Classic',
  zen: 'Zen',
  blitz: 'Blitz',
}

const boardW = OG_WIDTH - PANEL_W - REGION_PAD * 2 - 24 - (FRAME_PAD + 3) * 2 - CLOTH_PAD * 2
const boardH = (boardW / 17) * 10
const cell = boardW / 17
// the apple image fills the cell exactly like the game's 100%-of-cell sizing
const appleD = cell

const woodBar = {
  display: 'flex',
  background: `linear-gradient(180deg, ${WOOD_HI} 0%, ${WOOD} 58%, ${WOOD_LO} 100%)`,
  border: `3px solid ${WOOD_LINE}`,
  borderRadius: 20,
} as const

// The game board's apple artwork (index.html #apple symbol), embedded as an
// image so the card's apples are pixel-identical to the game's. The digit
// stays a satori text element on top.
const APPLE_BODY_PATH =
  'M50 27 C44 20 28 18 19 30 C10 42 12 62 23 75 C32 86 44 89 50 82 C56 89 68 86 77 75 C88 62 90 42 81 30 C72 18 56 20 50 27 Z'

export function appleSvgImage(sizePx: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 100 100"><defs><radialGradient id="b" cx="36%" cy="30%" r="80%"><stop offset="0%" stop-color="#ffb3a0"/><stop offset="38%" stop-color="#fb5b48"/><stop offset="72%" stop-color="#e82c25"/><stop offset="100%" stop-color="#b80f1a"/></radialGradient><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5d94f"/><stop offset="1" stop-color="#4f9b26"/></linearGradient><clipPath id="c"><path d="${APPLE_BODY_PATH}"/></clipPath></defs><path d="${APPLE_BODY_PATH}" fill="url(#b)" stroke="#9c1018" stroke-width="3" stroke-linejoin="round"/><path d="M50 24 C49 16 52 11 57 7" fill="none" stroke="#7c4a22" stroke-width="5" stroke-linecap="round"/><path d="M53 21 C61 9 77 9 82 14 C78 26 62 30 53 21 Z" fill="url(#l)" stroke="#3f7d1d" stroke-width="2" stroke-linejoin="round"/><g clip-path="url(#c)"><ellipse cx="50" cy="88" rx="30" ry="18" fill="#8f0d16" opacity=".38"/></g><ellipse cx="32" cy="37" rx="4.5" ry="8" fill="#fff" opacity=".5" transform="rotate(-22 32 37)"/><circle cx="41" cy="29" r="2.4" fill="#fff" opacity=".55"/></svg>`
}

const APPLE_SVG_FALLBACK = `data:image/svg+xml;base64,${btoa(appleSvgImage(100))}`

type AppleRasterizer = (sizePx: number) => string
let rasterizeApple: AppleRasterizer | null = null
const appleImageCache = new Map<number, string>()

// ogRender installs the resvg rasterizer after the wasm stack initializes;
// rendering the apple once per size and reusing the PNG keeps 170 apples
// cheap. Until then (unit tests building the element tree directly) the raw
// SVG image is used.
export function setAppleRasterizer(rasterize: AppleRasterizer): void {
  rasterizeApple = rasterize
}

function appleImage(size: number): string {
  if (rasterizeApple === null) return APPLE_SVG_FALLBACK
  const key = Math.ceil(size * 2)
  let uri = appleImageCache.get(key)
  if (uri === undefined) {
    uri = rasterizeApple(key)
    appleImageCache.set(key, uri)
  }
  return uri
}

// NOTE on renderer cost: satori emits an SVG <mask> per element with a
// borderRadius, and resvg's software rasterizer scales superlinearly with
// mask count. Apples and gingham are embedded images (zero masks); only the
// frame, cloth, and mode pill keep their radius.
function apple(digit: string | null, size: number): ReactElement {
  return h(
    'div',
    {
      style: {
        position: 'relative',
        display: 'flex',
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: `url("${appleImage(size)}")`,
        backgroundSize: '100% 100%',
      },
    },
    digit === null
      ? null
      : h(
          'span',
          {
            style: {
              fontSize: size * 0.46,
              lineHeight: 1,
              fontWeight: 800,
              fontFamily: DISPLAY_FONT,
              color: '#fff',
              textShadow: '0 2px 0 rgba(122, 14, 5, 0.6)',
              transform: 'translateY(3%)',
            },
          },
          digit,
        ),
  )
}

function boardCells(payload: SharePayload): ReactElement[] {
  const cells: ReactElement[] = []
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 17; col++) {
      const i = row * 17 + col
      cells.push(
        h(
          'div',
          {
            key: i,
            style: {
              width: cell,
              height: cell,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            },
          },
          // cleared cells return to plain cloth, exactly like the game board
          payload.cleared[i] ? null : apple(payload.digits[i], appleD),
        ),
      )
    }
  }
  return cells
}

function resultBoard(payload: SharePayload): ReactElement {
  return h(
    'div',
    { style: { ...woodBar, padding: FRAME_PAD } },
    h(
      'div',
      {
        style: {
          position: 'relative',
          // satori sizes border-box: the padding must be added on top so the
          // grid's content area stays exactly boardW x boardH and no flex
          // line ever compresses
          width: boardW + CLOTH_PAD * 2,
          height: boardH + CLOTH_PAD * 2,
          padding: CLOTH_PAD,
          borderRadius: 10,
          overflow: 'hidden',
          backgroundColor: MINT,
          backgroundImage: `url("${GINGHAM_TILE}")`,
          backgroundSize: '8px 8px',
          display: 'flex',
          flexWrap: 'wrap',
        },
      },
      ...boardCells(payload),
    ),
  )
}

function genericBoard(): ReactElement {
  return h(
    'div',
    { style: { ...woodBar, padding: FRAME_PAD } },
    h(
      'div',
      {
        style: {
          width: boardW,
          height: boardH,
          borderRadius: 10,
          backgroundColor: MINT,
          backgroundImage: `url("${GINGHAM_TILE}")`,
          backgroundSize: '8px 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      apple(null, cell * 5.4),
    ),
  )
}

function panel(payload: SharePayload | null): ReactElement {
  const headline =
    payload === null
      ? 'Clear them all!'
      : h(
          'span',
          { style: { display: 'flex', alignItems: 'baseline', gap: 10 } },
          h(
            'span',
            {
              style: {
                fontSize: 110,
                fontWeight: 800,
                fontFamily: DISPLAY_FONT,
                color: INK,
                lineHeight: 1,
              },
            },
            String(payload.score),
          ),
          h('span', { style: { fontSize: 32, fontWeight: 800, color: MUTED } }, '/ 170'),
        )
  const subline =
    payload === null
      ? 'Drag a box around apples that add up to 10.'
      : payload.score === 170
        ? 'Perfect! Can you do it too?'
        : 'Can you clear them all?'
  return h(
    'div',
    {
      style: {
        width: PANEL_W,
        height: OG_HEIGHT,
        padding: 44,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      },
    },
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      h(
        'div',
        {
          style: {
            fontSize: 34,
            fontWeight: 800,
            fontFamily: DISPLAY_FONT,
            color: WOOD,
            letterSpacing: 3,
          },
        },
        'FRUIT BOX',
      ),
      payload === null
        ? null
        : h(
            'div',
            {
              style: {
                alignSelf: 'flex-start',
                padding: '8px 18px',
                borderRadius: 999,
                background: `linear-gradient(180deg, ${WOOD_HI}, ${WOOD_LO})`,
                border: '2px solid rgba(255, 232, 184, 0.45)',
                color: '#ffe9b8',
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: 2,
              },
            },
            MODE_LABEL[payload.mode].toUpperCase(),
          ),
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          fontSize: payload === null ? 52 : 24,
          fontWeight: 800,
          color: INK,
          lineHeight: 1.2,
        },
      },
      headline,
    ),
    h('div', { style: { fontSize: 26, fontWeight: 800, color: INK } }, subline),
  )
}

export function buildCardElement(payload: SharePayload | null): ReactElement {
  return h(
    'div',
    {
      style: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        background: `radial-gradient(130% 95% at 50% -10%, ${CREAM} 0%, #ffeecb 52%, #ffdfae 100%)`,
        fontFamily: BODY_FONT,
      },
    },
    panel(payload),
    h(
      'div',
      {
        style: {
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: `${REGION_PAD}px ${REGION_PAD}px ${REGION_PAD}px 24px`,
        },
      },
      payload === null ? genericBoard() : resultBoard(payload),
    ),
  )
}

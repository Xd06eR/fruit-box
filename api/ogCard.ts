import { createElement as h, type ReactElement } from 'react'

import { formatTimeTenths } from '../src/features/records/clearTime.js'
import { isPerfect, perfectTimeTenths, type SharePayload } from '../src/features/records/shareCode.js'

import { DIGIT_PATHS } from './ogDigitPaths.js'

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

const RESULT_PANEL_W = 400
const RESULT_PANEL_PAD = 40
// frame padding (1.2%) and cloth margin (~2.7%) of the 744px host width,
// mirroring .board-host and .board-cloth's cqw padding in styles.css while
// keeping the 17x10 grid at an integer 680x400 (40px cells): fractional cell
// widths make Yoga's flexWrap push the 17th cell onto a clipped 11th row
const FRAME_PAD = 9
const CLOTH_PAD = 20
const REGION_LEFT = 16
const REGION_RIGHT = 40

const CREAM = '#fff9ec'
const INK = '#5b3a1e'
const WOOD_HI = '#c68b52'
const WOOD = '#8f5a2b'
const WOOD_LO = '#6f421d'
const WOOD_LINE = '#5c3617'
const WOOD_EDGE = '#4a2a10'
const MUTED = '#82623e'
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

const boardW =
  OG_WIDTH - RESULT_PANEL_W - REGION_LEFT - REGION_RIGHT - (FRAME_PAD + 3) * 2 - CLOTH_PAD * 2
const boardH = (boardW / 17) * 10
const cell = boardW / 17
// the apple image fills the cell exactly like the game's 100%-of-cell sizing
const appleD = cell

const woodBar = {
  display: 'flex',
  border: `3px solid ${WOOD_LINE}`,
} as const

// The game board's apple artwork (index.html #apple symbol), embedded as an
// image so the card's apples are pixel-identical to the game's. When the resvg
// rasterizer is installed, the digit and its two-layer dark-red shadow
// (mirroring .num in styles.css) are baked into the PNG as vector paths. Hero
// apples also bake a soft body drop-shadow; board apples omit it because a
// blurred shadow baked into a 40px PNG reads as a smudge across the 170-cell
// cloth. Baked PNGs cost zero per-cell satori textShadow masks (~7s per board).
const APPLE_BODY_PATH =
  'M50 27 C44 20 28 18 19 30 C10 42 12 62 23 75 C32 86 44 89 50 82 C56 89 68 86 77 75 C88 62 90 42 81 30 C72 18 56 20 50 27 Z'

export function appleSvgImage(sizePx: number, digit: string, hero = false): string {
  const unit = 100 / (sizePx / 2)
  const bodyDy = 3 * unit
  const bodyBlur = 3 * unit
  const hardDy = (hero ? 3.5 : 2) * unit
  const haloBlur = (hero ? 3.5 : 4) * unit
  const glyph = DIGIT_PATHS[digit] ?? ''
  const mark =
    glyph === ''
      ? ''
      : `<g transform="translate(0 3)"><path d="${glyph}" fill="rgba(122,14,5,0.5)" filter="url(#hb)" transform="translate(0 ${(hardDy * 0.5).toFixed(2)})"/><path d="${glyph}" fill="rgba(122,14,5,0.6)" transform="translate(0 ${hardDy.toFixed(2)})"/><path d="${glyph}" fill="#fff"/></g>`
  const dsDef = hero
    ? `<filter id="ds" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="${bodyDy.toFixed(2)}" stdDeviation="${(bodyBlur / 2).toFixed(2)}" flood-color="#50230a" flood-opacity="0.28"/></filter>`
    : ''
  const bodyFilter = hero ? ' filter="url(#ds)"' : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 100 100"><defs><radialGradient id="b" cx="36%" cy="30%" r="80%"><stop offset="0%" stop-color="#ffb3a0"/><stop offset="38%" stop-color="#fb5b48"/><stop offset="72%" stop-color="#e82c25"/><stop offset="100%" stop-color="#b80f1a"/></radialGradient><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5d94f"/><stop offset="1" stop-color="#4f9b26"/></linearGradient><clipPath id="c"><path d="${APPLE_BODY_PATH}"/></clipPath>${dsDef}<filter id="hb" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="${(haloBlur / 2).toFixed(2)}"/></filter></defs><g${bodyFilter}><path d="${APPLE_BODY_PATH}" fill="url(#b)" stroke="#9c1018" stroke-width="3" stroke-linejoin="round"/><path d="M50 24 C49 16 52 11 57 7" fill="none" stroke="#7c4a22" stroke-width="5" stroke-linecap="round"/><path d="M53 21 C61 9 77 9 82 14 C78 26 62 30 53 21 Z" fill="url(#l)" stroke="#3f7d1d" stroke-width="2" stroke-linejoin="round"/><g clip-path="url(#c)"><ellipse cx="50" cy="88" rx="30" ry="18" fill="#8f0d16" opacity=".38"/></g><ellipse cx="32" cy="37" rx="4.5" ry="8" fill="#fff" opacity=".5" transform="rotate(-22 32 37)"/><circle cx="41" cy="29" r="2.4" fill="#fff" opacity=".55"/>${mark}</g></svg>`
}

export const APPLE_SVG_FALLBACK = `data:image/svg+xml;base64,${btoa(appleSvgImage(100, ''))}`

type AppleRasterizer = (sizePx: number, digit: string, hero: boolean) => string
let rasterizeApple: AppleRasterizer | null = null
const appleImageCache = new Map<string, string>()

// ogRender installs the resvg rasterizer after the wasm stack initializes;
// rendering each (size, digit, hero) apple once and reusing the PNG keeps 170
// apples cheap. Passing null restores the raw SVG + text-span path used when
// building the element tree without the wasm stack.
export function setAppleRasterizer(rasterize: AppleRasterizer | null): void {
  if (rasterizeApple === rasterize) return
  rasterizeApple = rasterize
  appleImageCache.clear()
}

function appleImage(size: number, digit: string, hero: boolean): string {
  if (rasterizeApple === null) return APPLE_SVG_FALLBACK
  const px = Math.ceil(size * 2)
  const key = `${hero ? 'h' : 'b'}:${digit}:${px}`
  let uri = appleImageCache.get(key)
  if (uri === undefined) {
    uri = rasterizeApple(px, digit, hero)
    appleImageCache.set(key, uri)
  }
  return uri
}

// NOTE on renderer cost: satori emits an SVG <mask> per borderRadius and an
// offscreen <filter> group per boxShadow/textShadow; resvg's software
// rasterizer scales superlinearly with mask count and re-rasterizes any
// filtered subtree. Apples (with body and digit shadows baked in) and gingham
// are embedded images, and container boxShadows sit on childless layers
// (mirroring .board-cloth::before) so the 170-cell grid is never filtered.
function apple(
  digit: string,
  size: number,
  style: Record<string, unknown> = {},
  hero = false,
): ReactElement {
  return h(
    'div',
    {
      style: {
        position: 'relative',
        display: 'flex',
        width: size,
        height: size,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: `url("${appleImage(size, digit, hero)}")`,
        backgroundSize: '100% 100%',
        ...style,
      },
    },
    rasterizeApple !== null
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

function wordmark(fontSize: number, shadowDrop: number): ReactElement {
  return h(
    'div',
    {
      style: {
        fontFamily: DISPLAY_FONT,
        fontWeight: 800,
        fontSize,
        lineHeight: 1,
        color: WOOD,
        letterSpacing: -1,
        whiteSpace: 'nowrap',
        textShadow: `0 3px 0 #fff, 0 ${shadowDrop}px 0 rgba(74,42,16,0.22)`,
      },
    },
    'Fruit Box',
  )
}

function cardRoot(children: ReactElement[]): ReactElement {
  return h(
    'div',
    {
      style: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        background: `radial-gradient(130% 95% at 50% -10%, ${CREAM} 0%, #ffeecb 52%, #ffdfae 100%)`,
        fontFamily: BODY_FONT,
        overflow: 'hidden',
      },
    },
    ...children,
  )
}

// Generic card: brand wordmark + rule on the left, a compact tilted picnic
// crate holding two hero apples (3 and 7) on a fine 14px gingham weave.
function genericCard(): ReactElement {
  const clothPad = 14
  return cardRoot([
    h(
      'div',
      {
        style: {
          width: 500,
          height: OG_HEIGHT,
          flexShrink: 0,
          padding: '56px 16px 56px 64px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        },
      },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 18 } },
        wordmark(84, 6),
        h(
          'div',
          {
            style: {
              fontFamily: DISPLAY_FONT,
              fontWeight: 800,
              fontSize: 54,
              lineHeight: 1.05,
              color: INK,
            },
          },
          'Clear them all!',
        ),
        h(
          'div',
          {
            style: {
              fontFamily: BODY_FONT,
              fontWeight: 800,
              fontSize: 26,
              lineHeight: 1.35,
              color: INK,
              maxWidth: 410,
            },
          },
          'Drag a box around apples that add up to 10.',
        ),
      ),
    ),
    h(
      'div',
      {
        style: {
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingRight: 36,
        },
      },
      h(
        'div',
        {
          style: {
            ...woodBar,
            width: 456 + clothPad * 2 + 38,
            height: 252 + clothPad * 2 + 38,
            transform: 'rotate(-3deg)',
            padding: 16,
            borderRadius: 28,
            background: `linear-gradient(180deg, ${WOOD_HI} 0%, ${WOOD} 58%, ${WOOD_LO} 100%)`,
            boxShadow: '0 16px 30px rgba(96,54,16,0.18)',
          },
        },
        h(
          'div',
          {
            style: {
              flex: 1,
              padding: clothPad,
              borderRadius: 16,
              backgroundColor: MINT,
              backgroundImage: `url("${GINGHAM_TILE}")`,
              backgroundSize: '14px 14px',
              boxShadow: 'inset 0 0 0 2px rgba(92,54,23,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 456,
                height: 252,
                flexShrink: 0,
              },
            },
            apple('3', 236, { marginRight: -16, transform: 'rotate(-10deg) translateY(5px)' }, true),
            apple('7', 236, { transform: 'rotate(9deg) translateY(-5px)' }, true),
          ),
        ),
      ),
    ),
  ])
}

function resultBoard(payload: SharePayload): ReactElement {
  // A perfect clear redraws the opening board so the card never unfurls as an
  // empty cloth that reads like a broken image.
  const perfect = isPerfect(payload)
  const cells: ReactElement[] = []
  for (let i = 0; i < 170; i++) {
    // cleared cells return to plain cloth, exactly like the game board
    cells.push(
      perfect || !payload.cleared[i]
        ? h(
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
            apple(payload.digits[i], appleD),
          )
        : h('div', {
            key: i,
            style: { width: cell, height: cell, flexShrink: 0 },
          }),
    )
  }
  const clothOuterW = boardW + CLOTH_PAD * 2
  const clothOuterH = boardH + CLOTH_PAD * 2
  const frameOuterW = clothOuterW + (FRAME_PAD + 3) * 2
  const frameOuterH = clothOuterH + (FRAME_PAD + 3) * 2
  return h(
    'div',
    {
      style: {
        position: 'relative',
        display: 'flex',
        width: frameOuterW,
        height: frameOuterH,
        flexShrink: 0,
      },
    },
    // Childless backing plate with the game .board-host chrome: keeps the frame
    // gradient and shadows out of the 170-apple subtree. Satori ignores the
    // `inset` shorthand, so absolute layers carry explicit top/left/width/height.
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: frameOuterW,
        height: frameOuterH,
        ...woodBar,
        borderRadius: 26,
        background: 'linear-gradient(180deg, #a9713c 0%, #7c4c22 100%)',
        boxShadow: `0 8px 0 ${WOOD_EDGE}, 0 18px 34px rgba(96,54,16,0.35), inset 0 2px 0 rgba(255,255,255,0.28)`,
      },
    }),
    h(
      'div',
      {
        style: {
          position: 'relative',
          width: frameOuterW,
          height: frameOuterH,
          // the 3px border sits on the childless backing plate, so the content
          // wrapper insets by FRAME_PAD + 3 to keep 9px of wood inside the
          // border on all four sides (only the bottom adds the 8px lip)
          padding: FRAME_PAD + 3,
          display: 'flex',
        },
      },
      h(
        'div',
        {
          style: {
            position: 'relative',
            // satori sizes border-box: the padding must be added on top so the
            // grid's content area stays exactly boardW x boardH and no flex
            // line ever compresses
            width: clothOuterW,
            height: clothOuterH,
            padding: CLOTH_PAD,
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: MINT,
            display: 'flex',
            flexWrap: 'wrap',
          },
        },
        // Childless gingham + four-sided inset-rim layer, mirroring
        // .board-cloth::before without wrapping the 170-cell grid in a filter.
        h('div', {
          style: {
            position: 'absolute',
            top: 0,
            left: 0,
            width: clothOuterW,
            height: clothOuterH,
            borderRadius: 16,
            backgroundImage: `url("${GINGHAM_TILE}")`,
            // the game's 1.05cqw resolves against the cloth's content box
            // (boardW = 680px), pinning the 0.1785 tile-to-cell ratio
            backgroundSize: '7.14px 7.14px',
            boxShadow:
              'inset 0 3px 12px rgba(60,90,30,0.3), inset 0 0 0 2px rgba(255,255,255,0.6)',
          },
        }),
        h(
          'div',
          {
            style: {
              position: 'relative',
              width: boardW,
              height: boardH,
              flexShrink: 0,
              display: 'flex',
              flexWrap: 'wrap',
            },
          },
          ...cells,
        ),
      ),
    ),
  )
}

function resultCard(payload: SharePayload): ReactElement {
  const timeTenths = perfectTimeTenths(payload)
  const sublineStyle = {
    fontSize: 25,
    fontWeight: 800,
    color: INK,
    lineHeight: 1.32,
  } as const
  return cardRoot([
    h(
      'div',
      {
        style: {
          width: RESULT_PANEL_W,
          height: OG_HEIGHT,
          flexShrink: 0,
          padding: `44px ${RESULT_PANEL_PAD}px`,
          display: 'flex',
          flexDirection: 'column',
        },
      },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 } },
        wordmark(76, 5),
        h(
          'div',
          {
            style: {
              padding: '6px 18px',
              borderRadius: 999,
              background: `linear-gradient(180deg, ${WOOD_HI} 0%, ${WOOD} 58%, ${WOOD_LO} 100%)`,
              border: `2px solid ${WOOD_LINE}`,
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.28)',
              color: '#ffe9b8',
              fontSize: 19,
              fontWeight: 900,
              letterSpacing: 2.28,
              lineHeight: 1.2,
            },
          },
          MODE_LABEL[payload.mode].toUpperCase(),
        ),
      ),
      h(
        'div',
        {
          style: {
            marginTop: 'auto',
            marginBottom: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: timeTenths === undefined ? 18 : 12,
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'baseline', gap: 10 } },
          h(
            'span',
            {
              style: {
                fontSize: 108,
                fontWeight: 800,
                fontFamily: DISPLAY_FONT,
                color: INK,
                lineHeight: 1,
              },
            },
            String(payload.score),
          ),
          h('span', { style: { fontSize: 30, fontWeight: 800, color: MUTED } }, '/ 170'),
        ),
        ...(timeTenths !== undefined
          ? [
              h(
                'div',
                {
                  style: {
                    fontSize: 28,
                    fontWeight: 800,
                    color: INK,
                    lineHeight: 1.2,
                  },
                },
                `Time ${formatTimeTenths(timeTenths)}`,
              ),
            ]
          : []),
        isPerfect(payload)
          ? h(
              'div',
              {
                style: {
                  ...sublineStyle,
                  lineHeight: 1.28,
                  display: 'flex',
                  flexDirection: 'column',
                },
              },
              h('span', null, 'Perfect!'),
              h('span', null, 'Can you do it too?'),
            )
          : h('div', { style: sublineStyle }, 'Can you clear them all?'),
      ),
    ),
    h(
      'div',
      {
        style: {
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: `28px ${REGION_RIGHT}px 28px ${REGION_LEFT}px`,
        },
      },
      resultBoard(payload),
    ),
  ])
}

export function buildCardElement(payload: SharePayload | null): ReactElement {
  return payload === null ? genericCard() : resultCard(payload)
}

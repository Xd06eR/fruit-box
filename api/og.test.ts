import { afterEach, describe, expect, it, vi } from 'vitest'

import { encodeShareCode } from '../src/features/records'

import {
  APPLE_SVG_FALLBACK,
  appleSvgImage,
  buildCardElement,
  OG_HEIGHT,
  OG_WIDTH,
  setAppleRasterizer,
} from './ogCard'
import { DIGIT_PATHS } from './ogDigitPaths'
import { loadFonts } from './ogFonts'
import { handler } from './og'
import * as ogRender from './ogRender'

const PAYLOAD = {
  mode: 'classic' as const,
  score: 96,
  digits: Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join(''),
  cleared: Array.from({ length: 170 }, (_, i) => i % 3 === 0),
}

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47]

function pngSize(buffer: ArrayBuffer): { width: number; height: number } {
  const view = new DataView(buffer)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

function textLeaves(node: unknown): string[] {
  if (typeof node !== 'object' || node === null) return typeof node === 'string' ? [node] : []
  const element = node as { props?: { children?: unknown } }
  const children = element.props?.children
  if (children === undefined || children === null) return []
  return (Array.isArray(children) ? children : [children]).flatMap(textLeaves)
}

interface StyledElement {
  props: { style?: Record<string, unknown>; children?: unknown }
}

function findByText(node: unknown, text: string): StyledElement | null {
  if (typeof node !== 'object' || node === null) return null
  const element = node as StyledElement
  const children = element.props?.children
  if (children === text) return element
  for (const child of Array.isArray(children) ? children : [children]) {
    const found = findByText(child, text)
    if (found !== null) return found
  }
  return null
}

function elementsWithBackground(node: unknown, fragment: string): StyledElement[] {
  if (typeof node !== 'object' || node === null) return []
  const element = node as StyledElement
  const children = element.props?.children
  const bg = element.props?.style?.backgroundImage ?? element.props?.style?.background
  const here = typeof bg === 'string' && bg.includes(fragment) ? [element] : []
  return [
    ...here,
    ...(Array.isArray(children) ? children : [children]).flatMap((child) =>
      elementsWithBackground(child, fragment),
    ),
  ]
}

function elementsWithTransform(node: unknown, transform: string): StyledElement[] {
  if (typeof node !== 'object' || node === null) return []
  const element = node as StyledElement
  const children = element.props?.children
  const here = element.props?.style?.transform === transform ? [element] : []
  return [
    ...here,
    ...(Array.isArray(children) ? children : [children]).flatMap((child) =>
      elementsWithTransform(child, transform),
    ),
  ]
}

function elementsWithStyle(node: unknown, match: Record<string, unknown>): StyledElement[] {
  if (typeof node !== 'object' || node === null) return []
  const element = node as StyledElement
  const children = element.props?.children
  const style = element.props?.style ?? {}
  const here = Object.entries(match).every(([k, v]) => style[k] === v) ? [element] : []
  return [
    ...here,
    ...(Array.isArray(children) ? children : [children]).flatMap((child) =>
      elementsWithStyle(child, match),
    ),
  ]
}

afterEach(() => {
  setAppleRasterizer(null)
  vi.restoreAllMocks()
})

describe('appleSvgImage', () => {
  it('bakes the game two-layer digit shadow without a body smudge on board apples', () => {
    const boardPx = Math.ceil((680 / 17) * 2)
    expect(boardPx).toBe(80)
    const board = appleSvgImage(boardPx, '3')
    expect(board.split(DIGIT_PATHS['3'])).toHaveLength(4)
    expect(board).not.toContain('<feDropShadow')
    expect(board).toContain('<feGaussianBlur')
    expect(board).toContain('translate(0 5.00)')
    expect(board).toContain('id="hb" x="-60%" y="-40%" width="220%" height="180%"')
    expect(board).toContain('stdDeviation="5.00"')
    expect(board).not.toContain('<mask')
  })

  it('keeps the soft body lift and subtle digit shadow on hero apples', () => {
    const hero = appleSvgImage(472, '7', true)
    expect(hero.split(DIGIT_PATHS['7'])).toHaveLength(4)
    expect(hero).toContain('<feDropShadow')
    expect(hero).toContain('translate(0 1.48)')
    expect(hero).not.toContain('translate(0 4.93)')
  })
})

describe('buildCardElement', () => {
  it.each([
    ['generic', null],
    ['result', PAYLOAD],
    [
      'perfect',
      { ...PAYLOAD, score: 170, cleared: Array.from({ length: 170 }, () => true) },
    ],
  ] as const)('carries the shared Fruit Box wordmark on the %s card', (_name, payload) => {
    const card = buildCardElement(payload)
    const mark = findByText(card, 'Fruit Box')
    expect(mark?.props.style?.fontFamily).toBe('Baloo 2')
    expect(mark?.props.style?.fontWeight).toBe(800)
    expect(mark?.props.style?.color).toBe('#8f5a2b')
    expect(mark?.props.style?.whiteSpace).toBe('nowrap')
    expect(String(mark?.props.style?.textShadow)).toContain('rgba(74,42,16,0.22)')
    expect(textLeaves(card)).not.toContain('FRUIT BOX')
  })

  it('produces a 1200x630 card carrying the result facts', () => {
    const card = buildCardElement(PAYLOAD) as { props: { style: { width: number; height: number } } }
    expect(card.props.style.width).toBe(OG_WIDTH)
    expect(card.props.style.height).toBe(OG_HEIGHT)
    const text = textLeaves(card).join(' ')
    expect(text).toContain('Fruit Box')
    expect(text).toContain('CLASSIC')
    expect(text).toContain(String(PAYLOAD.score))
    expect(text).toContain('/ 170')
    expect(text).toContain('Can you clear them all?')
  })

  it('uses the standard muted ink on the / 170 suffix', () => {
    const suffix = findByText(buildCardElement(PAYLOAD), '/ 170')
    expect(suffix?.props.style?.color).toBe('#82623e')
  })

  it('celebrates a perfect 170/170 clear by redrawing the opening board', () => {
    const perfect = {
      ...PAYLOAD,
      score: 170,
      cleared: Array.from({ length: 170 }, () => true),
    }
    const card = buildCardElement(perfect)
    const leaves = textLeaves(card)
    const text = leaves.join(' ')
    expect(leaves).toContain('170')
    expect(text).toContain('Perfect! Can you do it too?')
    expect(text).not.toContain('Can you clear them all?')
    expect(leaves.filter((t) => /^[1-9]$/.test(t))).toHaveLength(170)
  })

  it('shows elapsed clear time on a timed perfect card and omits it when time is absent or forged', () => {
    const allCleared = Array.from({ length: 170 }, () => true)
    const timed = buildCardElement({ ...PAYLOAD, score: 170, cleared: allCleared, timeTenths: 473 })
    expect(textLeaves(timed)).toContain('Time 47.3s')
    const timeLine = findByText(timed, 'Time 47.3s')
    expect(timeLine?.props.style).toMatchObject({
      fontSize: 28,
      fontWeight: 800,
      color: '#5b3a1e',
      lineHeight: 1.2,
    })
    const timedStack = elementsWithStyle(timed, { marginTop: 'auto', marginBottom: 'auto', gap: 12 })
    expect(timedStack).toHaveLength(1)
    const stackChildren = timedStack[0].props.children as StyledElement[]
    expect(textLeaves(stackChildren[0]).join(' ')).toBe('170 / 170')
    expect(textLeaves(stackChildren[1]).join(' ')).toBe('Time 47.3s')
    expect(textLeaves(stackChildren[2]).join(' ')).toBe('Perfect! Can you do it too?')

    const timeLess = buildCardElement({ ...PAYLOAD, score: 170, cleared: allCleared })
    expect(textLeaves(timeLess).join(' ')).not.toContain('Time ')
    expect(elementsWithStyle(timeLess, { marginTop: 'auto', marginBottom: 'auto', gap: 18 })).toHaveLength(1)

    const forged = buildCardElement({
      ...PAYLOAD,
      score: 170,
      cleared: Array.from({ length: 170 }, (_, i) => i < 10),
      timeTenths: 473,
    })
    expect(textLeaves(forged).join(' ')).not.toContain('Time ')
  })

  it('keeps live cells and the standard challenge CTA when a crafted payload claims 170 without clearing every cell', () => {
    const forged = {
      ...PAYLOAD,
      score: 170,
      cleared: Array.from({ length: 170 }, (_, i) => i < 10),
    }
    const card = buildCardElement(forged)
    const leaves = textLeaves(card)
    expect(leaves.filter((t) => /^[1-9]$/.test(t))).toHaveLength(160)
    expect(leaves.join(' ')).toContain('Can you clear them all?')
    expect(leaves).not.toContain('Perfect!')
  })

  it('renders one digit leaf per live apple', () => {
    const live = PAYLOAD.cleared.filter((c) => !c).length
    const digits = textLeaves(buildCardElement(PAYLOAD)).filter((t) => /^[1-9]$/.test(t))
    expect(digits).toHaveLength(live)
  })

  it('switches between baked PNGs and text digits when the rasterizer is reset', () => {
    const live = PAYLOAD.cleared.filter((c) => !c).length
    setAppleRasterizer(() => 'data:image/png;base64,AAAA')
    expect(textLeaves(buildCardElement(null)).filter((t) => /^[1-9]$/.test(t))).toHaveLength(0)
    setAppleRasterizer(null)
    expect(textLeaves(buildCardElement(null)).filter((t) => /^[1-9]$/.test(t))).toHaveLength(2)
    expect(textLeaves(buildCardElement(PAYLOAD)).filter((t) => /^[1-9]$/.test(t))).toHaveLength(live)
  })

  it('matches the in-game frame, four-sided cloth inset shadow, and childless layers on result cards', () => {
    const card = buildCardElement(PAYLOAD)
    const frame = elementsWithBackground(card, 'linear-gradient(180deg, #a9713c 0%, #7c4c22 100%)')
    expect(frame).toHaveLength(1)
    expect(frame[0].props.style?.borderRadius).toBe(26)
    expect(frame[0].props.style?.width).toBe(744)
    expect(Number(frame[0].props.style?.height)).toBeGreaterThan(400)
    expect(frame[0].props.style?.border).toBe('3px solid #5c3617')
    expect(frame[0].props.style?.boxShadow).toBe(
      '0 8px 0 #4a2a10, 0 18px 34px rgba(96,54,16,0.35), inset 0 2px 0 rgba(255,255,255,0.28)',
    )
    expect(frame[0].props.children ?? null).toBeNull()

    // The 3px border lives on the childless backing plate, so the content
    // wrapper must inset by FRAME_PAD + 3 to leave equal wood on all 4 sides.
    // Frame padding (1.2% of host width) and cloth padding (~2.7%) mirror
    // the live board's cqw chrome; integer 40px cells keep Yoga's flexWrap
    // from rounding the 17th cell onto a clipped 11th row.
    const hostW = Number(frame[0].props.style?.width)
    const frameContent = elementsWithStyle(card, { padding: 12, display: 'flex' })
    expect(frameContent).toHaveLength(1)

    const wells = elementsWithStyle(card, { padding: 20, flexWrap: 'wrap' })
    expect(wells).toHaveLength(1)
    const well = wells[0]
    expect(Number(frameContent[0].props.style?.width) - 12 * 2).toBe(well.props.style?.width)
    expect(Number(frameContent[0].props.style?.height) - 12 * 2).toBeCloseTo(
      Number(well.props.style?.height),
      5,
    )
    const woodPx = Number(frameContent[0].props.style?.padding) - 3
    expect(woodPx / hostW).toBeCloseTo(0.012, 2)
    expect(Number(well.props.style?.padding) / hostW).toBeCloseTo(0.026, 2)
    expect(well.props.style?.borderRadius).toBe(16)
    expect(well.props.style?.boxShadow).toBeUndefined()

    const overlays = elementsWithStyle(card, { backgroundSize: '7.14px 7.14px' })
    expect(overlays).toHaveLength(1)
    expect(overlays[0].props.style?.width).toBe(720)
    expect(Number(overlays[0].props.style?.height)).toBeGreaterThan(400)
    expect(overlays[0].props.style?.border).toBeUndefined()
    expect(overlays[0].props.style?.boxShadow).toBe(
      'inset 0 3px 12px rgba(60,90,30,0.3), inset 0 0 0 2px rgba(255,255,255,0.6)',
    )
    expect(overlays[0].props.children ?? null).toBeNull()

    // The subtree carrying all 170 cells must sit outside any boxShadow filter group.
    const cellGrid = elementsWithStyle(card, { flexWrap: 'wrap' })
    for (const grid of cellGrid) {
      expect(grid.props.style?.boxShadow).toBeUndefined()
    }
    const grid = cellGrid.find((el) => el.props.style?.padding === undefined)
    expect(Number(grid?.props.style?.width) / 17).toBe(40)
    expect(Number(grid?.props.style?.height) / 10).toBe(40)
    // Pin the 170 cell elements themselves, not just their container: 40.5px
    // cells inside a 680px grid still wrap onto an 11th clipped row in Yoga.
    const gridChildren = grid?.props.children
    const gridCells = (Array.isArray(gridChildren) ? gridChildren : [gridChildren]) as StyledElement[]
    expect(gridCells).toHaveLength(170)
    for (const cellEl of gridCells) {
      expect(cellEl.props.style?.width).toBe(40)
      expect(cellEl.props.style?.height).toBe(40)
      expect(cellEl.props.style?.flexShrink).toBe(0)
    }
  })

  it('matches the in-game result mode pill gradient, top highlight, and tracking', () => {
    const chip = findByText(buildCardElement(PAYLOAD), 'CLASSIC')
    expect(chip?.props.style?.background).toBe(
      'linear-gradient(180deg, #c68b52 0%, #8f5a2b 58%, #6f421d 100%)',
    )
    expect(chip?.props.style?.boxShadow).toBe('inset 0 2px 0 rgba(255,255,255,0.28)')
    expect(chip?.props.style?.letterSpacing).toBe(2.28)
  })

  it('renders the generic card as a compact tilted crate with two tilted hero apples (3 and 7)', () => {
    const card = buildCardElement(null)
    const leaves = textLeaves(card)
    const text = leaves.join(' ')
    expect(text).toContain('Fruit Box')
    expect(text).toContain('Clear them all!')
    expect(text).toContain('Drag a box around apples that add up to 10.')
    expect(text).not.toContain('/ 170')
    expect(leaves.filter((t) => /^[1-9]$/.test(t))).toEqual(['3', '7'])

    const heroes = elementsWithBackground(card, APPLE_SVG_FALLBACK)
    expect(heroes).toHaveLength(2)
    expect(heroes.map((el) => [el.props.style?.width, el.props.style?.transform])).toEqual([
      [236, 'rotate(-10deg) translateY(5px)'],
      [236, 'rotate(9deg) translateY(-5px)'],
    ])

    const crates = elementsWithTransform(card, 'rotate(-3deg)')
    expect(crates).toHaveLength(1)
    expect(crates[0].props.style?.width).toBe(522)
    expect(crates[0].props.style?.height).toBe(318)
  })
})

describe('loadFonts', () => {
  it('returns the bundled weights with real font data', () => {
    const fonts = loadFonts()
    expect(fonts.map((f) => [f.name, f.weight])).toEqual([
      ['Nunito', 800],
      ['Nunito', 900],
      ['Baloo 2', 800],
    ])
    for (const font of fonts) {
      expect(font.data.byteLength).toBeGreaterThan(40_000)
    }
  })
})

describe('og handler', () => {
  it(
    'renders a result card PNG at OG dimensions for a valid code',
    { timeout: 30_000 },
    async () => {
      const code = encodeShareCode(PAYLOAD)
      const response = await handler.fetch(new Request(`https://x.example/api/og?c=${code}`))
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toBe('image/png')
      expect(response.headers.get('cache-control')).toBe(
        'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
      )
      const buffer = await response.arrayBuffer()
      expect([...new Uint8Array(buffer).slice(0, 4)]).toEqual(PNG_MAGIC)
      expect(pngSize(buffer)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT })
    },
  )

  it(
    'renders a full 170-apple board well inside the serverless time budget',
    { timeout: 30_000 },
    async () => {
      const perfectCode = encodeShareCode({
        ...PAYLOAD,
        score: 170,
        cleared: Array.from({ length: 170 }, () => true),
      })
      const start = performance.now()
      const response = await handler.fetch(new Request(`https://x.example/api/og?c=${perfectCode}`))
      expect(response.status).toBe(200)
      // Per-cell satori textShadow masks push a 170-apple render past 6.5s.
      expect(performance.now() - start).toBeLessThan(5_000)
    },
  )

  it('renders the generic card for an invalid code', async () => {
    const response = await handler.fetch(new Request('https://x.example/api/og?c=!!!'))
    expect(response.status).toBe(200)
    const bytes = new Uint8Array(await response.arrayBuffer())
    expect([...bytes.slice(0, 4)]).toEqual(PNG_MAGIC)
  })

  it('renders the generic card when the code is missing', async () => {
    const response = await handler.fetch(new Request('https://x.example/api/og'))
    expect(response.status).toBe(200)
  })

  it('returns an uncached JSON 500 when rendering fails', async () => {
    vi.spyOn(ogRender, 'renderCardImage').mockRejectedValueOnce(new Error('wasm boom'))
    const response = await handler.fetch(new Request('https://x.example/api/og'))
    expect(response.status).toBe(500)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({ error: 'Failed to render preview image' })
  })
})

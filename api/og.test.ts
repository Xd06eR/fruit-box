import { describe, expect, it, vi } from 'vitest'

import { encodeShareCode } from '../src/features/records'

import { buildCardElement, OG_HEIGHT, OG_WIDTH } from './ogCard'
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

describe('buildCardElement', () => {
  it('produces a 1200x630 card carrying the result facts', () => {
    const card = buildCardElement(PAYLOAD) as { props: { style: { width: number; height: number } } }
    expect(card.props.style.width).toBe(OG_WIDTH)
    expect(card.props.style.height).toBe(OG_HEIGHT)
    const text = textLeaves(card).join(' ')
    expect(text).toContain('FRUIT BOX')
    expect(text).toContain('CLASSIC')
    expect(text).toContain(String(PAYLOAD.score))
    expect(text).toContain('/ 170')
    expect(text).toContain('Can you clear them all?')
  })

  it('celebrates a perfect 170/170 clear on the result card', () => {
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
    expect(textLeaves(card).filter((t) => /^[1-9]$/.test(t))).toHaveLength(0)
  })

  it('renders one digit leaf per live apple', () => {
    const live = PAYLOAD.cleared.filter((c) => !c).length
    const digits = textLeaves(buildCardElement(PAYLOAD)).filter((t) => /^[1-9]$/.test(t))
    expect(digits).toHaveLength(live)
  })

  it('renders a generic card teaching the rule without result facts', () => {
    const text = textLeaves(buildCardElement(null)).join(' ')
    expect(text).toContain('FRUIT BOX')
    expect(text).toContain('Clear them all!')
    expect(text).toContain('Drag a box around apples that add up to 10.')
    expect(text).not.toContain('/ 170')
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

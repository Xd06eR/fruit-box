import { readFile } from 'node:fs/promises'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { encodeShareCode } from '../src/features/records'

import { buildResultHtml, handler, metaFor, resetResultRouteCache } from './result'

const CODE = encodeShareCode({
  mode: 'blitz',
  score: 147,
  digits: Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join(''),
  cleared: Array.from({ length: 170 }, (_, i) => i % 3 === 0),
})

describe('metaFor', () => {
  it('builds per-result meta for a valid code', () => {
    expect(metaFor(CODE, 'https://fruit-box.example')).toEqual({
      title: 'Fruit Box — Blitz 147/170',
      description:
        'I cleared 147 of 170 apples in Blitz. Can you clear them all?',
      imageAlt: 'Fruit Box Blitz board with 147 of 170 apples cleared',
      url: `https://fruit-box.example/r/${CODE}`,
      image: `https://fruit-box.example/api/og?c=${CODE}`,
    })
  })

  it('celebrates a perfect 170/170 clear in the preview description', () => {
    const perfectCode = encodeShareCode({
      mode: 'classic',
      score: 170,
      digits: Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join(''),
      cleared: Array.from({ length: 170 }, () => true),
    })
    expect(metaFor(perfectCode, 'https://fruit-box.example')).toEqual({
      title: 'Fruit Box — Classic 170/170',
      description: 'I cleared all 170 apples in Classic! Can you do it too?',
      imageAlt: 'Fruit Box Classic board with 170 of 170 apples cleared',
      url: `https://fruit-box.example/r/${perfectCode}`,
      image: `https://fruit-box.example/api/og?c=${perfectCode}`,
    })
  })

  it('includes elapsed time in perfect description and imageAlt while keeping the uniform title', () => {
    const timedPerfectCode = encodeShareCode({
      mode: 'blitz',
      score: 170,
      digits: Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join(''),
      cleared: Array.from({ length: 170 }, () => true),
      timeTenths: 418,
    })
    expect(metaFor(timedPerfectCode, 'https://fruit-box.example')).toEqual({
      title: 'Fruit Box — Blitz 170/170',
      description: 'I cleared all 170 apples in Blitz in 41.8s! Can you do it too?',
      imageAlt: 'Fruit Box Blitz board with 170 of 170 apples cleared in 41.8s',
      url: `https://fruit-box.example/r/${timedPerfectCode}`,
      image: `https://fruit-box.example/api/og?c=${timedPerfectCode}`,
    })
  })

  it('does not celebrate a forged 170 score when cells remain uncleared', () => {
    const forgedCode = encodeShareCode({
      mode: 'classic',
      score: 170,
      digits: Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join(''),
      cleared: Array.from({ length: 170 }, (_, i) => i < 10),
      timeTenths: 473,
    })
    const meta = metaFor(forgedCode, 'https://fruit-box.example')
    expect(forgedCode).toHaveLength(147)
    expect(meta.description).toBe(
      'I cleared 170 of 170 apples in Classic. Can you clear them all?',
    )
    expect(meta.imageAlt).toBe('Fruit Box Classic board with 170 of 170 apples cleared')
  })

  it('falls back to generic meta for a missing or invalid code', () => {
    expect(metaFor('!!!', 'https://fruit-box.example')).toEqual({
      title: 'Fruit Box',
      description:
        'Drag a box around apples that add up to 10. Can you clear them all?',
      imageAlt: 'Fruit Box — drag a box around apples that add up to 10',
      url: 'https://fruit-box.example/',
      image: 'https://fruit-box.example/api/og',
    })
    expect(metaFor(null, 'https://fruit-box.example')).toEqual(
      metaFor('!!!', 'https://fruit-box.example'),
    )
  })
})

describe('buildResultHtml', () => {
  const fixture = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Fruit Box</title>
    <!-- seo:start -->
    <meta name="description" content="Shell description" />
    <meta property="og:title" content="Fruit Box" />
    <meta property="og:image:alt" content="Shell image alt" />
    <!-- seo:end -->
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/assets/index-abc.js"></script>
  </body>
</html>
`

  it('replaces the title and the shell seo block without touching the body', () => {
    const meta = metaFor(CODE, 'https://fruit-box.example')
    const html = buildResultHtml(fixture, meta)
    expect(html).toContain(`<title>${meta.title}</title>`)
    expect(html).not.toContain('<title>Fruit Box</title>\n')
    expect(html).toContain(`<meta property="og:image" content="${meta.image}" />`)
    expect(html).toContain(`<meta property="og:image:alt" content="${meta.imageAlt}" />`)
    expect(html).toContain(`<meta property="og:title" content="${meta.title}" />`)
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(html).toContain('<meta name="robots" content="noindex" />')
    // the shell's own tags are replaced, never duplicated
    expect(html).not.toContain('Shell description')
    expect(html).not.toContain('Shell image alt')
    expect((html.match(/<meta name="description"/g) ?? []).length).toBe(1)
    expect((html.match(/<meta property="og:title"/g) ?? []).length).toBe(1)
    expect((html.match(/<meta property="og:image:alt"/g) ?? []).length).toBe(1)
    expect(html.trimEnd().endsWith('</html>')).toBe(true)
    expect(html).toContain('<script type="module" src="/assets/index-abc.js"></script>')
    expect((html.match(/<head>/g) ?? []).length).toBe(1)
  })

  it('escapes meta values before injecting them', () => {
    const html = buildResultHtml(fixture, {
      title: 'A & B "quoted" <tag>',
      description: 'x & y',
      imageAlt: 'a & "b" <c>',
      url: 'https://e.example/r/ab',
      image: 'https://e.example/api/og?c=ab',
    })
    expect(html).toContain('content="A &amp; B &quot;quoted&quot; &lt;tag&gt;" />')
    expect(html).toContain('content="a &amp; &quot;b&quot; &lt;c&gt;" />')
    expect(html).toContain('<title>A &amp; B &quot;quoted&quot; &lt;tag&gt;</title>')
    expect(html).not.toContain('content="A & B')
  })

  it('fails loudly when the shell markers drift', () => {
    expect(() => buildResultHtml('<html></html>', metaFor(null, 'https://e.example'))).toThrow(
      /title marker/,
    )
    expect(() =>
      buildResultHtml('<html><head><title>Fruit Box</title>', metaFor(null, 'https://e.example')),
    ).toThrow(/seo markers/)
  })

  it('keeps the real shell description and image alt in sync with the metaFor fallback', async () => {
    const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
    const fallback = metaFor(null, 'https://e.example')
    expect(shell).toContain(`content="${fallback.description}"`)
    expect(shell).toContain(`content="${fallback.imageAlt}"`)
    // both tags must live inside the replaced seo block so /r/ pages never duplicate them
    const resultHtml = buildResultHtml(shell, metaFor(CODE, 'https://e.example'))
    expect((resultHtml.match(/<meta name="description"/g) ?? []).length).toBe(1)
    expect((resultHtml.match(/<meta property="og:image:alt"/g) ?? []).length).toBe(1)
  })

  it('keeps the real shell markers in place — losing them 500s every /r/ request', async () => {
    const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
    expect(shell).toContain('<title>Fruit Box</title>')
    expect(shell).toContain('<!-- seo:start -->')
    expect(shell).toContain('<!-- seo:end -->')
  })
})

describe('site favicon', () => {
  it('links a static 32px PNG fallback before the SVG favicon outside the replaced seo block', async () => {
    const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
    const pngLink = '<link rel="icon" type="image/png" sizes="any" href="/favicon-32.png" />'
    const svgLink = '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />'
    const pngAt = shell.indexOf(pngLink)
    const svgAt = shell.indexOf(svgLink)
    const seoStart = shell.indexOf('<!-- seo:start -->')
    expect(shell).not.toContain('href="data:,"')
    expect(pngAt).toBeGreaterThan(-1)
    expect(svgAt).toBeGreaterThan(pngAt)
    expect(seoStart).toBeGreaterThan(svgAt)

    const resultHtml = buildResultHtml(shell, metaFor(CODE, 'https://e.example'))
    expect(resultHtml).toContain(pngLink)
    expect(resultHtml).toContain(svgLink)
  })

  it('ships a Variant B favicon.svg matching the in-game #apple paths and a 32x32 PNG fallback', async () => {
    const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
    const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8')
    const png = await readFile(new URL('../public/favicon-32.png', import.meta.url))

    const pathOf = (prefix: string): string => {
      const match = shell.match(new RegExp(`<path d="(${prefix}[^"]+)"`))
      if (match === null) throw new Error(`missing #apple path ${prefix}`)
      return match[1]
    }
    for (const prefix of ['M50 27 ', 'M50 24 ', 'M53 21 ']) {
      expect(svg).toContain(`d="${pathOf(prefix)}"`)
    }
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(svg).toContain('viewBox="0 0 100 100"')
    expect(svg).toContain('scale(1.1)')
    expect(svg).toContain('stroke="#9c1018" stroke-width="4"')
    expect(svg).toContain('stroke="#7c4a22" stroke-width="5.6"')
    expect(svg).toContain('scale(1.15)')
    for (const color of ['#ffb3a0', '#fb5b48', '#e82c25', '#b80f1a', '#a5d94f', '#4f9b26', '#3f7d1d', '#8f0d16']) {
      expect(svg).toContain(color)
    }
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/)

    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
    expect(png.readUInt32BE(16)).toBe(32)
    expect(png.readUInt32BE(20)).toBe(32)
  })
})

describe('handler', () => {
  afterEach(() => {
    resetResultRouteCache()
    vi.unstubAllGlobals()
  })

  const STUB_SHELL =
    '<!doctype html><html><head><title>Fruit Box</title><!-- seo:start --><!-- seo:end --></head><body></body></html>'

  function stubIndexHtml() {
    const fetchMock = vi.fn().mockResolvedValue(new Response(STUB_SHELL, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('serves index.html with result meta for /r/:code', async () => {
    const fetchMock = stubIndexHtml()
    const response = await handler.fetch(
      new Request(`https://fruit-box.example/api/result?code=${CODE}`),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/html')
    const html = await response.text()
    expect(html).toContain(`<title>Fruit Box — Blitz 147/170</title>`)
    expect(html).toContain(`<meta property="og:image" content="https://fruit-box.example/api/og?c=${CODE}" />`)
    expect(fetchMock).toHaveBeenCalledWith(new URL('https://fruit-box.example/index.html'), {
      signal: expect.any(AbortSignal),
    })
  })

  it('still serves the app with generic meta when the code is invalid', async () => {
    stubIndexHtml()
    const response = await handler.fetch(
      new Request('https://fruit-box.example/api/result?code=!!!'),
    )
    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toContain('<title>Fruit Box</title>')
    expect(html).toContain('<meta property="og:image" content="https://fruit-box.example/api/og" />')
  })

  it('returns an uncached, noindex HTML 500 page without leaking internals when the shell fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')))
    const response = await handler.fetch(
      new Request(`https://fruit-box.example/api/result?code=${CODE}`),
    )
    expect(response.status).toBe(500)
    expect(response.headers.get('content-type')).toContain('text/html')
    expect(response.headers.get('cache-control')).toBe('no-store')
    const html = await response.text()
    expect(html).toContain('<title>Fruit Box — Page unavailable</title>')
    expect(html).toContain('<meta name="robots" content="noindex" />')
    expect(html).toContain("Fruit Box couldn't load this page. Please try again.")
    expect(html).toContain('<a href="/">Back to Fruit Box</a>')
    expect(html).not.toContain('boom')
  })

  it('styles the 500 page as a self-contained Fruit Box paper card with same-origin fonts and favicon', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')))
    const response = await handler.fetch(
      new Request(`https://fruit-box.example/api/result?code=${CODE}`),
    )
    expect(response.status).toBe(500)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const html = await response.text()

    const pngLink = '<link rel="icon" type="image/png" sizes="any" href="/favicon-32.png" />'
    const svgLink = '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />'
    expect(html.indexOf(pngLink)).toBeGreaterThan(-1)
    expect(html.indexOf(svgLink)).toBeGreaterThan(html.indexOf(pngLink))

    expect(html).toContain("font-family: 'Baloo 2'; src: url('/fonts/baloo-2.woff2') format('woff2')")
    expect(html).toContain("font-family: 'Nunito'; src: url('/fonts/nunito.woff2') format('woff2')")
    expect(html).toContain('font-display: swap')
    for (const stop of ['#fff9ec', '#ffeecb', '#ffdfae']) {
      expect(html).toContain(stop)
    }
    expect(html).toContain('border-radius: 22px')
    expect(html).toContain('0 4px 0 var(--wood-edge)')
    expect(html).toContain('min-height: 44px')
    expect(html).toContain('main > a:focus-visible')
    expect(html).toContain('@media (prefers-reduced-motion: reduce)')

    const markTag = html.match(/<img\b[^>]*>/)?.[0] ?? ''
    expect(markTag).toContain('src="/favicon.svg"')
    expect(markTag).toContain('alt=""')
    expect(markTag).toContain('width="72"')
    expect(markTag).toContain('height="72"')
    expect(html).toContain('<h1>Fruit Box</h1>')
    expect(html).toContain("Fruit Box couldn't load this page. Please try again.")
    expect(html).toContain('<a href="/">Back to Fruit Box</a>')

    expect(html).not.toContain('<script')
    expect(html).not.toMatch(/https?:\/\//)
    expect(html).not.toContain('boom')
  })

  it('recovers after a transient shell-fetch failure instead of poisoning the instance', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(new Response(STUB_SHELL, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const first = await handler.fetch(new Request(`https://fruit-box.example/api/result?code=${CODE}`))
    expect(first.status).toBe(500)
    const second = await handler.fetch(new Request(`https://fruit-box.example/api/result?code=${CODE}`))
    expect(second.status).toBe(200)
  })

  it('fetches the shell once across requests and marks the response cacheable', async () => {
    const fetchMock = stubIndexHtml()
    const first = await handler.fetch(new Request(`https://fruit-box.example/api/result?code=${CODE}`))
    const second = await handler.fetch(new Request(`https://fruit-box.example/api/result?code=${CODE}`))
    expect(first.headers.get('cache-control')).toBe(
      'public, s-maxage=3600, stale-while-revalidate=86400',
    )
    expect(second.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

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
        'I cleared 147 of 170 apples in Blitz mode. Can you clear the whole box?',
      url: `https://fruit-box.example/r/${CODE}`,
      image: `https://fruit-box.example/api/og?c=${CODE}`,
    })
  })

  it('falls back to generic meta for a missing or invalid code', () => {
    expect(metaFor('!!!', 'https://fruit-box.example')).toEqual({
      title: 'Fruit Box',
      description:
        'Drag a rectangle around apples that total exactly 10. Can you clear the whole box?',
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
    expect(html).toContain(`<meta property="og:title" content="${meta.title}" />`)
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(html).toContain('<meta name="robots" content="noindex" />')
    // the shell's own tags are replaced, never duplicated
    expect(html).not.toContain('Shell description')
    expect((html.match(/<meta name="description"/g) ?? []).length).toBe(1)
    expect((html.match(/<meta property="og:title"/g) ?? []).length).toBe(1)
    expect(html.trimEnd().endsWith('</html>')).toBe(true)
    expect(html).toContain('<script type="module" src="/assets/index-abc.js"></script>')
    expect((html.match(/<head>/g) ?? []).length).toBe(1)
  })

  it('escapes meta values before injecting them', () => {
    const html = buildResultHtml(fixture, {
      title: 'A & B "quoted" <tag>',
      description: 'x & y',
      url: 'https://e.example/r/ab',
      image: 'https://e.example/api/og?c=ab',
    })
    expect(html).toContain('content="A &amp; B &quot;quoted&quot; &lt;tag&gt;" />')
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

  it('keeps the real shell description in sync with the metaFor fallback', async () => {
    const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
    expect(shell).toContain(`content="${metaFor(null, 'https://e.example').description}"`)
  })

  it('keeps the real shell markers in place — losing them 500s every /r/ request', async () => {
    const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
    expect(shell).toContain('<title>Fruit Box</title>')
    expect(shell).toContain('<!-- seo:start -->')
    expect(shell).toContain('<!-- seo:end -->')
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

  it('returns 500 when the app shell cannot be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')))
    const response = await handler.fetch(
      new Request(`https://fruit-box.example/api/result?code=${CODE}`),
    )
    expect(response.status).toBe(500)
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

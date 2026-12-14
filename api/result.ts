// Node ESM on Vercel rejects directory imports, so the codec is imported by
// file path instead of through the records barrel.
import { formatTimeTenths } from '../src/features/records/clearTime.js'
import { decodeShareCode, isPerfect, perfectTimeTenths } from '../src/features/records/shareCode.js'

export interface ResultMeta {
  title: string
  description: string
  imageAlt: string
  url: string
  image: string
}

export function buildResultHtml(html: string, meta: ResultMeta): string {
  const metaBlock = [
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="robots" content="noindex" />',
    `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
  ].join('\n    ')
  const titleMarker = '<title>Fruit Box</title>'
  if (!html.includes(titleMarker)) throw new Error('index.html is missing the title marker')
  const titled = html.replace(titleMarker, `<title>${escapeHtml(meta.title)}</title>`)
  // The shell's own SEO block is replaced, never appended to: a result page
  // must carry exactly one description and one set of OG tags.
  const seoStart = titled.indexOf('<!-- seo:start -->')
  const seoEnd = titled.indexOf('<!-- seo:end -->')
  if (seoStart === -1 || seoEnd === -1 || seoEnd < seoStart) {
    throw new Error('index.html is missing the seo markers')
  }
  const blockEnd = seoEnd + '<!-- seo:end -->'.length
  return `${titled.slice(0, seoStart)}<!-- seo:start -->\n    ${metaBlock}\n    <!-- seo:end -->${titled.slice(blockEnd)}`
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

let indexHtmlPromise: Promise<string> | null = null

export function resetResultRouteCache(): void {
  indexHtmlPromise = null
}

function fetchIndexHtml(origin: string): Promise<string> {
  indexHtmlPromise ??= fetch(new URL('/index.html', origin), { signal: AbortSignal.timeout(5000) }).then(
    (response) => {
      if (!response.ok) throw new Error(`index.html responded ${response.status}`)
      return response.text()
    },
  )
  // A failed fetch must not poison every later request in this instance.
  indexHtmlPromise.catch(() => {
    indexHtmlPromise = null
  })
  return indexHtmlPromise
}

// Self-contained fallback for shell-fetch or marker failures: inline CSS and
// fixed geometry render with zero subresources, while same-origin static fonts
// and favicon progressively restore the app's Baloo 2 / Nunito voice.
const ERROR_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <title>Fruit Box — Page unavailable</title>
    <link rel="icon" type="image/png" sizes="any" href="/favicon-32.png" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>
      @font-face { font-family: 'Baloo 2'; src: url('/fonts/baloo-2.woff2') format('woff2'); font-weight: 400 800; font-display: swap; }
      @font-face { font-family: 'Nunito'; src: url('/fonts/nunito.woff2') format('woff2'); font-weight: 200 1000; font-display: swap; }
      :root { --wood-hi: #c68b52; --wood: #8f5a2b; --wood-lo: #6f421d; --wood-edge: #4a2a10; --wood-line: #5c3617; --paper: #fffdf4; --ink: #5b3a1e; --muted: #82623e; --focus: #2f7de1; }
      * { box-sizing: border-box; }
      html, body { margin: 0; min-height: 100%; }
      body {
        min-height: 100vh;
        min-height: 100dvh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        color: var(--ink);
        background: radial-gradient(130% 95% at 50% -10%, #fff9ec 0%, #ffeecb 52%, #ffdfae 100%);
        font-family: 'Nunito', 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      ::selection { background: rgba(255, 200, 40, 0.45); color: var(--ink); }
      main {
        width: min(92vw, 22rem);
        padding: 24px 22px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        text-align: center;
        background: linear-gradient(180deg, var(--paper), #ffe9bd);
        border: 2px solid var(--wood-line);
        border-radius: 22px;
        box-shadow: 0 4px 0 var(--wood-edge), 0 16px 32px rgba(96, 54, 16, 0.2), inset 0 2px 0 #fff;
      }
      .mark { width: 72px; height: 72px; margin-bottom: 2px; }
      h1 {
        margin: 0;
        font-family: 'Baloo 2', 'Nunito', system-ui, sans-serif;
        font-size: 2rem;
        font-weight: 800;
        line-height: 1.1;
        color: var(--wood);
        text-shadow: 0 2px 0 #fff, 0 4px 0 rgba(74, 42, 16, 0.2);
      }
      p { margin: 0 0 6px; font-weight: 700; line-height: 1.45; color: var(--muted); text-wrap: pretty; }
      main > a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 44px;
        padding: 8px 20px;
        border: 2px solid var(--wood-line);
        border-radius: 999px;
        background: linear-gradient(180deg, var(--wood-hi) 0%, var(--wood) 58%, var(--wood-lo) 100%);
        box-shadow: 0 4px 0 var(--wood-edge), inset 0 2px 0 rgba(255, 255, 255, 0.35);
        color: #ffe9b8;
        font-weight: 800;
        font-size: 1rem;
        line-height: 1.2;
        text-decoration: none;
        white-space: nowrap;
        transition: transform 120ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 120ms cubic-bezier(0.16, 1, 0.3, 1), filter 120ms cubic-bezier(0.16, 1, 0.3, 1);
      }
      @media (hover: hover) { main > a:hover { filter: brightness(1.04); } }
      main > a:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--wood-edge), inset 0 2px 0 rgba(255, 255, 255, 0.35); }
      main > a:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
      @media (prefers-reduced-motion: reduce) { main > a { transition: none; } }
    </style>
  </head>
  <body>
    <main>
      <img class="mark" src="/favicon.svg" alt="" width="72" height="72" />
      <h1>Fruit Box</h1>
      <p>Fruit Box couldn't load this page. Please try again.</p>
      <a href="/">Back to Fruit Box</a>
    </main>
  </body>
</html>
`

export const handler = {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const code = url.searchParams.get('code')
    try {
      const [html, meta] = await Promise.all([
        fetchIndexHtml(url.origin),
        Promise.resolve(metaFor(code, url.origin)),
      ])
      return new Response(buildResultHtml(html, meta), {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      })
    } catch (error) {
      console.error('result route failed', error)
      return new Response(ERROR_HTML, {
        status: 500,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        },
      })
    }
  },
}

export default handler


const MODE_LABEL: Record<string, string> = {
  classic: 'Classic',
  zen: 'Zen',
  blitz: 'Blitz',
}

export function metaFor(code: string | null, origin: string): ResultMeta {
  const payload = code === null ? null : decodeShareCode(code)
  if (payload === null) {
    return {
      title: 'Fruit Box',
      description:
        'Drag a box around apples that add up to 10. Can you clear them all?',
      imageAlt: 'Fruit Box — drag a box around apples that add up to 10',
      url: `${origin}/`,
      image: `${origin}/api/og`,
    }
  }
  const label = MODE_LABEL[payload.mode]
  const timeTenths = perfectTimeTenths(payload)
  if (timeTenths !== undefined) {
    const time = formatTimeTenths(timeTenths)
    return {
      title: `Fruit Box — ${label} ${payload.score}/170`,
      description: `I cleared all 170 apples in ${label} in ${time}! Can you do it too?`,
      imageAlt: `Fruit Box ${label} board with 170 of 170 apples cleared in ${time}`,
      url: `${origin}/r/${code}`,
      image: `${origin}/api/og?c=${code}`,
    }
  }
  return {
    title: `Fruit Box — ${label} ${payload.score}/170`,
    description: isPerfect(payload)
      ? `I cleared all 170 apples in ${label}! Can you do it too?`
      : `I cleared ${payload.score} of 170 apples in ${label}. Can you clear them all?`,
    imageAlt: `Fruit Box ${label} board with ${payload.score} of 170 apples cleared`,
    url: `${origin}/r/${code}`,
    image: `${origin}/api/og?c=${code}`,
  }
}

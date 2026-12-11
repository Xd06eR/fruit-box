// Node ESM on Vercel rejects directory imports, so the codec is imported by
// file path instead of through the records barrel.
import { decodeShareCode } from '../src/features/records/shareCode.js'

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

const ERROR_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <title>Fruit Box — Page unavailable</title>
  </head>
  <body>
    <main>
      <h1>Fruit Box</h1>
      <p>Fruit Box couldn't load this page. Please try again.</p>
      <p><a href="/">Back to Fruit Box</a></p>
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
  return {
    title: `Fruit Box — ${label} ${payload.score}/170`,
    description:
      payload.score === 170
        ? `I cleared all 170 apples in ${label}! Can you do it too?`
        : `I cleared ${payload.score} of 170 apples in ${label}. Can you clear them all?`,
    imageAlt: `Fruit Box ${label} board with ${payload.score} of 170 apples cleared`,
    url: `${origin}/r/${code}`,
    image: `${origin}/api/og?c=${code}`,
  }
}

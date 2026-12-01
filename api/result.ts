// Node ESM on Vercel rejects directory imports, so the codec is imported by
// file path instead of through the records barrel.
import { decodeShareCode } from '../src/features/records/shareCode.js'

export interface ResultMeta {
  title: string
  description: string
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
      return new Response('Failed to load result page', { status: 500 })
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
        'Drag a rectangle around apples that total exactly 10. Can you clear the whole box?',
      url: `${origin}/`,
      image: `${origin}/api/og`,
    }
  }
  const label = MODE_LABEL[payload.mode]
  return {
    title: `Fruit Box — ${label} ${payload.score}/170`,
    description: `I cleared ${payload.score} of 170 apples in ${label} mode. Can you clear the whole box?`,
    url: `${origin}/r/${code}`,
    image: `${origin}/api/og?c=${code}`,
  }
}

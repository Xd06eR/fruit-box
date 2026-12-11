import { decodeShareCode } from '../src/features/records/shareCode.js'

import { renderCardImage } from './ogRender.js'

export const handler = {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const code = url.searchParams.get('c')
    const payload = code === null ? null : decodeShareCode(code)
    try {
      return await renderCardImage(payload)
    } catch (error) {
      console.error('og render failed', error)
      return Response.json(
        { error: 'Failed to render preview image' },
        { status: 500, headers: { 'cache-control': 'no-store' } },
      )
    }
  },
}

export default handler

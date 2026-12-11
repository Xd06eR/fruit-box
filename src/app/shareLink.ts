import { encodeShareCode } from '@/features/records'
import type { SharePayload } from '@/features/records'

export function resultUrl(payload: SharePayload): string {
  return `${location.origin}/r/${encodeShareCode(payload)}`
}

const RESULT_PATH = /^\/r\/([^/]+)$/

// Route detection accepts any single segment after /r/ (matching Vercel's /r/:code
// rewrite); decodeShareCode judges the code itself so malformed codes like /r/!!!
// still render the invalid-link card and reset cleanly to /.
export function matchResultPath(pathname: string): string | null {
  return RESULT_PATH.exec(pathname)?.[1] ?? null
}

// Share = copy the result link to the clipboard. No share sheet, no image copy, no download.
export async function shareResultLink(payload: SharePayload): Promise<void> {
  await navigator.clipboard.writeText(resultUrl(payload))
}

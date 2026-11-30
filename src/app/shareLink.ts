import { encodeShareCode } from '@/features/records'
import type { SharePayload } from '@/features/records'

export function resultUrl(payload: SharePayload): string {
  return `${location.origin}/r/${encodeShareCode(payload)}`
}

// Share = copy the result link to the clipboard. No share sheet, no image copy, no download.
export async function shareResultLink(payload: SharePayload): Promise<void> {
  await navigator.clipboard.writeText(resultUrl(payload))
}

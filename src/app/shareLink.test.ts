import { afterEach, describe, expect, it, vi } from 'vitest'

import { shareResultLink } from './shareLink'

const PAYLOAD = {
  mode: 'classic' as const,
  score: 96,
  digits: Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join(''),
  cleared: Array.from({ length: 170 }, (_, i) => i % 3 === 0),
}

describe('shareResultLink', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('copies the result link to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('location', { origin: 'https://fruit-box.example' })
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    await shareResultLink(PAYLOAD)
    expect(writeText).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/fruit-box\.example\/r\/.+/),
    )
  })

  it('propagates a clipboard failure so the caller can toast it', async () => {
    vi.stubGlobal('location', { origin: 'https://fruit-box.example' })
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    })
    await expect(shareResultLink(PAYLOAD)).rejects.toThrow('denied')
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'

import { matchResultPath, shareResultLink } from './shareLink'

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

describe('matchResultPath', () => {
  it('captures any single segment after /r/ so decodeShareCode can judge validity', () => {
    expect(matchResultPath('/r/abc_123-X')).toBe('abc_123-X')
    expect(matchResultPath('/r/!!!')).toBe('!!!')
    expect(matchResultPath('/r/abc%20def')).toBe('abc%20def')
  })

  it('returns null outside a single-segment /r/ route', () => {
    expect(matchResultPath('/')).toBeNull()
    expect(matchResultPath('/r')).toBeNull()
    expect(matchResultPath('/r/')).toBeNull()
    expect(matchResultPath('/r/a/b')).toBeNull()
    expect(matchResultPath('/menu')).toBeNull()
  })
})

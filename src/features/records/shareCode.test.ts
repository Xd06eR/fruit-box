import { describe, expect, it } from 'vitest'

import { decodeShareCode, encodeShareCode } from './shareCode'

const DIGITS = Array.from({ length: 170 }, (_, i) => String((i % 9) + 1)).join('')

function makePayload(overrides: Partial<Parameters<typeof encodeShareCode>[0]> = {}) {
  return {
    mode: 'blitz' as const,
    score: 147,
    digits: DIGITS,
    cleared: Array.from({ length: 170 }, (_, i) => i % 3 === 0),
    ...overrides,
  }
}

describe('share code round trip', () => {
  it.each(['classic', 'zen', 'blitz'] as const)('round-trips mode %s', (mode) => {
    const payload = makePayload({ mode })
    expect(decodeShareCode(encodeShareCode(payload))).toEqual(payload)
  })

  it.each([0, 1, 169, 170])('round-trips boundary score %i', (score) => {
    const payload = makePayload({ score })
    expect(decodeShareCode(encodeShareCode(payload))).toEqual(payload)
  })

  it('round-trips an all-cleared board', () => {
    const payload = makePayload({ cleared: Array.from({ length: 170 }, () => true) })
    expect(decodeShareCode(encodeShareCode(payload))).toEqual(payload)
  })

  // The wire format is baked into every link already shared: pin it with a
  // golden vector so a symmetric encode/decode drift fails loudly.
  it('matches the golden wire vector', () => {
    const GOLDEN =
      'pMSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kSNFZ4kkkkkkkkkkkkkkkkkkkkkkkkkkkkg'
    expect(encodeShareCode(makePayload())).toBe(GOLDEN)
    expect(decodeShareCode(GOLDEN)).toEqual(makePayload())
  })
})

describe('share code rejection', () => {
  it('returns null for codes that are not 144 base64url characters', () => {
    expect(decodeShareCode('')).toBeNull()
    expect(decodeShareCode('abc')).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(143)}=`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(143)}+`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(145)}`)).toBeNull()
  })

  it('returns null when the bit fields fail payload validation', () => {
    const binary = String.fromCharCode(...new Uint8Array(108).fill(0xff))
    const code = btoa(binary).replaceAll('+', '-').replaceAll('/', '_')
    expect(decodeShareCode(code)).toBeNull()
  })

  it('returns null when digits encode to zero', () => {
    const binary = String.fromCharCode(...new Uint8Array(108))
    const code = btoa(binary).replaceAll('+', '-').replaceAll('/', '_')
    expect(decodeShareCode(code)).toBeNull()
  })

  it('rejects a payload its own decoder would fail', () => {
    expect(() => encodeShareCode(makePayload({ score: 171 }))).toThrow()
    expect(() =>
      encodeShareCode(makePayload({ digits: `${'0'}${DIGITS.slice(1)}` })),
    ).toThrow()
    expect(() => encodeShareCode(makePayload({ cleared: [true] }))).toThrow()
  })
})

import { describe, expect, it } from 'vitest'

import { decodeShareCode, encodeShareCode, perfectTimeTenths } from './shareCode'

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

  it('keeps time-less perfect payloads at 144 characters with timeTenths undefined', () => {
    const code = encodeShareCode(makePayload({ score: 170, cleared: Array.from({ length: 170 }, () => true) }))
    expect(code).toHaveLength(144)
    expect(decodeShareCode(code)?.timeTenths).toBeUndefined()
  })

  it('appends a 2-byte timeTenths trailer without altering the frozen 108-byte prefix', () => {
    const base = makePayload({ mode: 'classic', score: 170, cleared: Array.from({ length: 170 }, () => true) })
    const legacyCode = encodeShareCode(base)
    for (const timeTenths of [0, 473, 65_535]) {
      const code = encodeShareCode({ ...base, timeTenths })
      expect(code).toHaveLength(147)
      expect(code).not.toContain('=')
      expect(code.slice(0, 144)).toBe(legacyCode)
    }
  })

  it('pins the 110-byte trailer to an independent big-endian wire construction', () => {
    const base = makePayload({ mode: 'classic', score: 170, cleared: Array.from({ length: 170 }, () => true) })
    const code = encodeShareCode({ ...base, timeTenths: 473 })
    const raw = Buffer.from(`${code}=`, 'base64')
    expect(raw).toHaveLength(110)
    expect([raw[108], raw[109]]).toEqual([0x01, 0xd9])

    const bitText = [
      '00',
      (170).toString(2).padStart(8, '0'),
      ...Array.from(base.digits, (d) => Number(d).toString(2).padStart(4, '0')),
      '1'.repeat(170),
      '0000',
      (473).toString(2).padStart(16, '0'),
    ].join('')
    expect(bitText).toHaveLength(880)
    const expected = Buffer.alloc(110)
    for (let i = 0; i < bitText.length; i++) {
      if (bitText[i] === '1') expected[i >> 3] |= 0x80 >> (i & 7)
    }
    expect(code).toBe(expected.toString('base64url'))
  })

  it.each([0, 1, 65_535])('round-trips boundary timeTenths %i', (timeTenths) => {
    const timed = makePayload({ score: 170, cleared: Array.from({ length: 170 }, () => true), timeTenths })
    expect(decodeShareCode(encodeShareCode(timed))).toEqual(timed)
  })

  it('accepts a padded 148-character timed code', () => {
    const timed = makePayload({ score: 170, cleared: Array.from({ length: 170 }, () => true), timeTenths: 473 })
    const code = encodeShareCode(timed)
    expect(decodeShareCode(`${code}=`)).toEqual(timed)
  })
})

describe('perfectTimeTenths', () => {
  it('returns timeTenths only when score and cleared cells agree on a perfect clear', () => {
    const allCleared = Array.from({ length: 170 }, () => true)
    expect(perfectTimeTenths(makePayload({ score: 170, cleared: allCleared, timeTenths: 473 }))).toBe(473)
    expect(perfectTimeTenths(makePayload({ score: 170, cleared: allCleared }))).toBeUndefined()
    expect(
      perfectTimeTenths(makePayload({ score: 170, cleared: Array.from({ length: 170 }, (_, i) => i < 10), timeTenths: 473 })),
    ).toBeUndefined()
    expect(perfectTimeTenths(makePayload({ score: 147, timeTenths: 473 }))).toBeUndefined()
  })
})

describe('share code rejection', () => {
  it('returns null for codes outside the 144-char legacy and 147/148-char timed lengths', () => {
    expect(decodeShareCode('')).toBeNull()
    expect(decodeShareCode('abc')).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(143)}=`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(143)}+`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(145)}`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(146)}`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(147)}=`)).toBeNull()
    expect(decodeShareCode(`${'a'.repeat(149)}`)).toBeNull()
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
    expect(() => encodeShareCode(makePayload({ timeTenths: -1 }))).toThrow()
    expect(() => encodeShareCode(makePayload({ timeTenths: 65_536 }))).toThrow()
    expect(() => encodeShareCode(makePayload({ timeTenths: 47.5 }))).toThrow()
  })
})

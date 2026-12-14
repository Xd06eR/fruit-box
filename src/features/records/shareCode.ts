import { z } from 'zod'

import type { Mode } from '@/features/game'

export interface SharePayload {
  mode: Mode
  score: number
  digits: string
  cleared: boolean[]
  timeTenths?: number
}

// Score and cleared travel as independent fields on the wire, so a crafted
// payload can set one without the other; perfect copy and board redraws
// require both to agree.
export function isPerfect(payload: SharePayload): boolean {
  return payload.score === BOARD_CELLS && payload.cleared.every(Boolean)
}

export function perfectTimeTenths(payload: SharePayload): number | undefined {
  return isPerfect(payload) ? payload.timeTenths : undefined
}

const BOARD_CELLS = 170
const LEGACY_BYTE_LENGTH = 108
const TIMED_BYTE_LENGTH = 110
const LEGACY_CODE_LENGTH = 144
const TIMED_CODE_LENGTH = 147
const TIMED_PADDED_CODE_LENGTH = 148

// Wire order must stay stable: it is baked into every link already shared.
const MODES = ['classic', 'zen', 'blitz'] as const

const sharePayloadSchema = z.object({
  mode: z.enum(MODES),
  score: z.number().int().min(0).max(BOARD_CELLS),
  digits: z.string().regex(/^[1-9]{170}$/),
  cleared: z.array(z.boolean()).length(BOARD_CELLS),
  timeTenths: z.number().int().min(0).max(65_535).optional(),
})

function writeBits(target: Uint8Array, bitCount: number): (value: number, width: number) => void {
  let pos = 0
  return (value, width) => {
    for (let i = width - 1; i >= 0; i--) {
      if (pos >= bitCount) throw new Error('share code bit overflow')
      if ((value >> i) & 1) target[pos >> 3] |= 0x80 >> (pos & 7)
      pos++
    }
  }
}

function readBits(source: Uint8Array): (width: number) => number {
  let pos = 0
  return (width) => {
    let value = 0
    for (let i = 0; i < width; i++) {
      value = (value << 1) | ((source[pos >> 3] >> (7 - (pos & 7))) & 1)
      pos++
    }
    return value
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function decodeBase64(encoded: string): Uint8Array {
  const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function fromBase64Url(code: string): Uint8Array | null {
  if (code.length === LEGACY_CODE_LENGTH && /^[A-Za-z0-9_-]{144}$/.test(code)) {
    return decodeBase64(code)
  }
  if (code.length === TIMED_CODE_LENGTH && /^[A-Za-z0-9_-]{147}$/.test(code)) {
    return decodeBase64(`${code}=`)
  }
  if (code.length === TIMED_PADDED_CODE_LENGTH && /^[A-Za-z0-9_-]{147}=$/.test(code)) {
    return decodeBase64(code)
  }
  return null
}

export function encodeShareCode(payload: SharePayload): string {
  const validated = sharePayloadSchema.parse(payload)
  const timeTenths = validated.timeTenths
  const bytes = new Uint8Array(timeTenths === undefined ? LEGACY_BYTE_LENGTH : TIMED_BYTE_LENGTH)
  const put = writeBits(bytes, LEGACY_BYTE_LENGTH * 8)
  put(MODES.indexOf(validated.mode), 2)
  put(validated.score, 8)
  for (let i = 0; i < BOARD_CELLS; i++) put(Number(validated.digits[i]), 4)
  for (let i = 0; i < BOARD_CELLS; i++) put(validated.cleared[i] ? 1 : 0, 1)
  if (timeTenths !== undefined) {
    bytes[LEGACY_BYTE_LENGTH] = (timeTenths >> 8) & 0xff
    bytes[LEGACY_BYTE_LENGTH + 1] = timeTenths & 0xff
  }
  return toBase64Url(bytes)
}

export function decodeShareCode(code: string): SharePayload | null {
  const bytes = fromBase64Url(code)
  if (bytes === null) return null
  const take = readBits(bytes)
  const mode = MODES[take(2)]
  const score = take(8)
  let digits = ''
  for (let i = 0; i < BOARD_CELLS; i++) digits += String(take(4))
  const cleared: boolean[] = []
  for (let i = 0; i < BOARD_CELLS; i++) cleared.push(take(1) === 1)
  const timeTenths =
    bytes.length === TIMED_BYTE_LENGTH
      ? (bytes[LEGACY_BYTE_LENGTH] << 8) | bytes[LEGACY_BYTE_LENGTH + 1]
      : undefined
  const parsed = sharePayloadSchema.safeParse({
    mode,
    score,
    digits,
    cleared,
    ...(timeTenths !== undefined ? { timeTenths } : {}),
  })
  return parsed.success ? parsed.data : null
}

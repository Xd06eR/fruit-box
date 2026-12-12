import { z } from 'zod'

import type { Mode } from '@/features/game'

export interface SharePayload {
  mode: Mode
  score: number
  digits: string
  cleared: boolean[]
}

// Score and cleared travel as independent fields on the wire, so a crafted
// payload can set one without the other; perfect copy and board redraws
// require both to agree.
export function isPerfect(payload: SharePayload): boolean {
  return payload.score === BOARD_CELLS && payload.cleared.every(Boolean)
}

const BOARD_CELLS = 170
const BYTE_LENGTH = 108
const CODE_LENGTH = 144

// Wire order must stay stable: it is baked into every link already shared.
const MODES = ['classic', 'zen', 'blitz'] as const

const sharePayloadSchema = z.object({
  mode: z.enum(MODES),
  score: z.number().int().min(0).max(BOARD_CELLS),
  digits: z.string().regex(/^[1-9]{170}$/),
  cleared: z.array(z.boolean()).length(BOARD_CELLS),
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
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_')
}

function fromBase64Url(code: string): Uint8Array | null {
  if (code.length !== CODE_LENGTH || !/^[A-Za-z0-9_-]{144}$/.test(code)) return null
  const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  if (binary.length !== BYTE_LENGTH) return null
  const bytes = new Uint8Array(BYTE_LENGTH)
  for (let i = 0; i < BYTE_LENGTH; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function encodeShareCode(payload: SharePayload): string {
  const validated = sharePayloadSchema.parse(payload)
  const bytes = new Uint8Array(BYTE_LENGTH)
  const put = writeBits(bytes, BYTE_LENGTH * 8)
  put(MODES.indexOf(validated.mode), 2)
  put(validated.score, 8)
  for (let i = 0; i < BOARD_CELLS; i++) put(Number(validated.digits[i]), 4)
  for (let i = 0; i < BOARD_CELLS; i++) put(validated.cleared[i] ? 1 : 0, 1)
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
  const parsed = sharePayloadSchema.safeParse({ mode, score, digits, cleared })
  return parsed.success ? parsed.data : null
}

import { z } from 'zod'

import type { Mode } from '@/features/game'

const BOARD_CELLS = 170

const recordEntrySchema = z.object({
  score: z.number().int().min(0).max(BOARD_CELLS),
  cleared: z.array(z.boolean()).length(BOARD_CELLS),
  digits: z.string().regex(/^[1-9]{170}$/),
  date: z.string().min(1),
  timeTenths: z.number().int().min(0).max(65_535).optional(),
})

const recordsSchema = z.object({
  classic: recordEntrySchema.optional(),
  zen: recordEntrySchema.optional(),
  blitz: recordEntrySchema.optional(),
})

export type RecordEntry = z.infer<typeof recordEntrySchema>
export type Records = z.infer<typeof recordsSchema>

const MODES = ['classic', 'zen', 'blitz'] as const

export function parseRecords(raw: unknown): Records {
  if (typeof raw !== 'object' || raw === null) {
    return {}
  }
  const source = raw as Record<string, unknown>
  const records: Records = {}
  for (const mode of MODES) {
    if (!(mode in source)) continue
    const parsed = recordEntrySchema.safeParse(source[mode])
    if (parsed.success) {
      records[mode] = parsed.data
    }
  }
  return records
}

export function updateBest(
  records: Records,
  mode: Mode,
  entry: RecordEntry,
): Records {
  const current = records[mode]
  if (current !== undefined) {
    if (entry.score < current.score) return records
    if (entry.score === current.score) {
      // Only a timed 170/170 can improve on an equal score; a time-less legacy
      // 170/170 has no baseline to defend, so the first timed clear sets it.
      const fasterPerfect =
        entry.score === BOARD_CELLS &&
        entry.timeTenths !== undefined &&
        (current.timeTenths === undefined || entry.timeTenths < current.timeTenths)
      if (!fasterPerfect) return records
    }
  }
  return { ...records, [mode]: entry }
}

const STORAGE_KEY = 'fruit-box.records.v1'

// Blocked storage (SecurityError), full quota (QuotaExceededError), and
// malformed JSON (SyntaxError) fall back to session-only records; unexpected
// errors (including bugs in JSON.stringify or parseRecords) still throw.
function isExpectedStorageError(error: unknown): boolean {
  return (
    error instanceof SyntaxError ||
    (error instanceof DOMException &&
      (error.name === 'SecurityError' || error.name === 'QuotaExceededError'))
  )
}

export function loadRecords(): Records {
  try {
    return parseRecords(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch (error) {
    if (!isExpectedStorageError(error)) throw error
    console.error('failed to load records', error)
    return {}
  }
}

export function saveRecords(next: Records): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (error) {
    if (!isExpectedStorageError(error)) throw error
    console.error('failed to save records', error)
  }
}

import { z } from 'zod'

import type { Mode } from '@/features/game'

const BOARD_CELLS = 170

const recordEntrySchema = z.object({
  score: z.number().int().min(0).max(BOARD_CELLS),
  cleared: z.array(z.boolean()).length(BOARD_CELLS),
  digits: z.string().regex(/^[1-9]{170}$/),
  date: z.string().min(1),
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
  if (current !== undefined && entry.score <= current.score) {
    return records
  }
  return { ...records, [mode]: entry }
}

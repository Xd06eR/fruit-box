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

import { z } from 'zod'

export const EntrySchema = z.object({
  id: z.string(),
  label: z.string(),
  position: z.number().int().min(1),
  is_anchor: z.boolean(),
  search_term: z.string(),
  facts: z.string().nullable(),
})

export const SortOptionSchema = z.object({
  label: z.string(),
  description: z.string(),
  entry_order: z.array(z.string()),
})

// Strict schema: validates Call 2 raw API response at ingestion.
// Invariant: only the anchor entry has facts at this stage.
export const SpectrumResponseSchema = z.object({
  system: z.string(),
  axis: z.string(),
  anchor_position: z.number().int().min(1),
  is_extreme: z.boolean(),
  thumbnail: z.string(),
  reframe_suggestions: z.array(z.string()),
  sort_options: z.array(SortOptionSchema),
  entries: z.array(EntrySchema),
})

export type Entry = z.infer<typeof EntrySchema>
export type SortOption = z.infer<typeof SortOptionSchema>
export type SpectrumResponse = z.infer<typeof SpectrumResponseSchema>

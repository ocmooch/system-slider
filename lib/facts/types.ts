import { z } from 'zod'

export const FactsEntryInputSchema = z.object({
  id: z.string(),
  label: z.string(),
  position: z.number().int().min(1),
})

export const FactsRequestSchema = z.object({
  entries: z.array(FactsEntryInputSchema),
  system: z.string(),
  axis: z.string(),
  framing: z.string().optional(),
})

export const FactsResultSchema = z.object({
  id: z.string(),
  facts: z.string().min(1),
})

export const FactsResponseSchema = z.object({
  results: z.array(FactsResultSchema),
})

export type FactsEntryInput = z.infer<typeof FactsEntryInputSchema>
export type FactsRequest = z.infer<typeof FactsRequestSchema>
export type FactsResult = z.infer<typeof FactsResultSchema>
export type FactsResponse = z.infer<typeof FactsResponseSchema>

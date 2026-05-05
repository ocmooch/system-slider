import { z } from 'zod'

const ValidateStatusSchema = z.enum(['CLEAN', 'CORRECTED', 'AMBIGUOUS', 'GIBBERISH'])

// Raw shape of the Anthropic API response for Call 1
export const ValidateApiResponseSchema = z.object({
  status: ValidateStatusSchema,
  corrected_input: z.string(),
  suggestions: z.array(z.string()),
})

export type ValidateApiResponse = z.infer<typeof ValidateApiResponseSchema>

// Public contract (A1 adapter)
export type ValidateResult = {
  valid: boolean
  corrected_input: string
  suggestions: string[]
}

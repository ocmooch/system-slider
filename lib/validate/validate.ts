import Anthropic from '@anthropic-ai/sdk'
import { ValidateApiResponseSchema, type ValidateResult } from './types'

const MODEL = 'claude-haiku-4-5-20251001'
const MAX_TOKENS_VALIDATE = 256

const SYSTEM_PROMPT = `You are a pre-flight input validator for a concept visualization app. Users submit a concept name they want to explore.

Classify the input as one of: CLEAN, CORRECTED, AMBIGUOUS, or GIBBERISH. Apply the rules in this order:

1. GIBBERISH — input is completely unintelligible: random characters, keyboard mash, or nonsense with no plausible meaning. Be generous: only use this if there is truly no plausible interpretation.
2. AMBIGUOUS — input is correctly spelled and recognizable, but refers to two or more genuinely distinct entities in the world (e.g. "Mercury" → planet / element / Roman god; "Python" → snake / programming language; "Crane" → bird / machine). Not ambiguous: a concept studied from multiple angles, like "Consciousness" (one concept) or "Democracy" (one political concept).
3. CORRECTED — input has a clear, unambiguous spelling error pointing to exactly one concept. Only use this if the word is actually misspelled — never apply CORRECTED to a correctly-spelled word, even technical terms.
4. CLEAN — input is correctly spelled with one clear meaning and no disambiguation needed.

For corrected_input: CLEAN → normalized (trimmed, appropriately capitalized); CORRECTED → corrected spelling; AMBIGUOUS → normalized; GIBBERISH → input as-is.
For suggestions: [] for CLEAN, CORRECTED, and GIBBERISH; 2–4 disambiguation strings for AMBIGUOUS (e.g. "Mercury (planet)", "Mercury (element)", "Mercury (Roman god)").

Respond only in valid JSON matching the schema. No explanation or wrapping text.`

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['CLEAN', 'CORRECTED', 'AMBIGUOUS', 'GIBBERISH'] },
    corrected_input: { type: 'string' },
    suggestions: { type: 'array', items: { type: 'string' } },
  },
  required: ['status', 'corrected_input', 'suggestions'],
  additionalProperties: false,
}

const MOCK_RESPONSES: Record<string, ValidateResult> = {
  'bicycle': { valid: true, corrected_input: 'Bicycle', suggestions: [] },
  'democracy': { valid: true, corrected_input: 'Democracy', suggestions: [] },
  'observable universe': { valid: true, corrected_input: 'Observable Universe', suggestions: [] },
  'bycicle': { valid: true, corrected_input: 'Bicycle', suggestions: [] },
  'bisycle': { valid: true, corrected_input: 'Bicycle', suggestions: [] },
  'mercury': {
    valid: true,
    corrected_input: 'Mercury',
    suggestions: ['Mercury (planet)', 'Mercury (element)', 'Mercury (Roman god)', 'Mercury (car brand)'],
  },
  'xzqwerty12345': { valid: false, corrected_input: 'xzqwerty12345', suggestions: [] },
}

type MessageParams = Anthropic.MessageCreateParamsNonStreaming & {
  output_config?: { format: { type: 'json_schema'; schema: object } }
}

const client = new Anthropic()

export async function validateInput(input: string): Promise<ValidateResult> {
  console.log(`[A1] validating: "${input}"`)

  if (process.env.USE_LIVE_API !== 'true') {
    const key = input.toLowerCase().trim()
    const mock = MOCK_RESPONSES[key]
    if (mock) return mock
    // Default: treat unrecognized mock inputs as CLEAN
    return { valid: true, corrected_input: input.trim(), suggestions: [] }
  }

  const params: MessageParams = {
    model: MODEL,
    max_tokens: MAX_TOKENS_VALIDATE,
    system: SYSTEM_PROMPT,
    output_config: {
      format: { type: 'json_schema', schema: RESPONSE_SCHEMA },
    },
    messages: [{ role: 'user', content: input }],
  }

  const message = (await client.messages.create(
    params as Parameters<typeof client.messages.create>[0],
  )) as Anthropic.Message

  const textBlock = message.content.find((b) => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') throw new Error('No text block in response')

  const apiResponse = ValidateApiResponseSchema.parse(JSON.parse(textBlock.text))
  return {
    valid: apiResponse.status !== 'GIBBERISH',
    corrected_input: apiResponse.corrected_input,
    suggestions: apiResponse.suggestions,
  }
}

import Anthropic from '@anthropic-ai/sdk'
import { FactsResponseSchema, type FactsEntryInput, type FactsResponse } from './types'

const MODEL = 'claude-haiku-4-5'
const MAX_TOKENS_FACTS = 1200
export const FACTS_BATCH_SIZE = 3

// User input is NEVER interpolated here — it goes in the user turn only.
const SYSTEM_PROMPT = `You generate concise, axis-aware facts for entries in a comparative spectrum.

Rules:
- Write exactly one sentence per entry. No more, no less.
- Each sentence should reveal something genuinely interesting about the entry, viewed through the axis lens.
- If a framing is provided, write every fact through that framing lens instead of the primary axis.
- Return a JSON object with a "results" array. Each element must have "id" (string) and "facts" (string).
- Include exactly one result per input entry, using the exact IDs provided.
- Respond only in valid JSON. No explanation, no wrapping text.`

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          facts: { type: 'string' },
        },
        required: ['id', 'facts'],
        additionalProperties: false,
      },
    },
  },
  required: ['results'],
  additionalProperties: false,
}

// Mock responses keyed by comma-joined entry IDs, ':framed' suffix when framing is present.
// Covers bicycle entries from the A3 spike. Add entries or set USE_LIVE_API=true for others.
const MOCK_RESPONSES: Record<string, FactsResponse> = {
  'kick-scooter,skateboard,unicycle': {
    results: [
      { id: 'kick-scooter', facts: 'The kick scooter has almost no mechanical complexity — its entire drivetrain is a single foot-to-ground push.' },
      { id: 'skateboard', facts: 'The skateboard has no steering mechanism; directional control comes entirely from weight distribution and board flex.' },
      { id: 'unicycle', facts: 'The unicycle achieves locomotion without a fixed frame or chain — balance is maintained through continuous rider microadjustment rather than any mechanical stabilizer.' },
    ],
  },
  'kick-scooter': {
    results: [
      { id: 'kick-scooter', facts: 'The kick scooter has almost no mechanical complexity — its entire drivetrain is a single foot-to-ground push.' },
    ],
  },
  'kick-scooter,skateboard,unicycle:framed': {
    results: [
      { id: 'kick-scooter', facts: "The kick scooter's world-changing impact was minimal at invention — it was a children's toy for decades before micro-mobility reframed it as urban transit." },
      { id: 'skateboard', facts: 'The skateboard quietly seeded a global subculture after its invention in the 1950s, with a cultural reach far beyond what its mechanical simplicity would suggest.' },
      { id: 'unicycle', facts: 'The unicycle changed almost nothing — born as a circus novelty, it never escaped that niche, making it one of the least world-altering vehicles ever built.' },
    ],
  },
}

// output_config is a newer Anthropic API feature not yet reflected in SDK TypeScript types.
type MessageParams = Anthropic.MessageCreateParamsNonStreaming & {
  output_config?: { format: { type: 'json_schema'; schema: object } }
}

const client = new Anthropic()

export async function generateFacts(
  entries: FactsEntryInput[],
  system: string,
  axis: string,
  framing?: string,
): Promise<FactsResponse> {
  if (entries.length === 0) return { results: [] }

  if (entries.length > FACTS_BATCH_SIZE) {
    throw new Error(
      `Batch too large: ${entries.length} entries exceeds FACTS_BATCH_SIZE (${FACTS_BATCH_SIZE})`,
    )
  }

  console.log(
    `[A3] generating facts for: [${entries.map((e) => e.id).join(', ')}]` +
      (framing ? ` (framing: "${framing}")` : ''),
  )

  if (process.env.USE_LIVE_API !== 'true') {
    const key = entries.map((e) => e.id).join(',') + (framing ? ':framed' : '')
    const mock = MOCK_RESPONSES[key]
    if (!mock) {
      throw new Error(
        `No mock response for key "${key}" — add to MOCK_RESPONSES or set USE_LIVE_API=true`,
      )
    }
    return mock
  }

  const entryList = entries.map((e) => `- id: "${e.id}", label: "${e.label}"`).join('\n')

  const userParts = [
    `System: ${system}`,
    `Axis: ${axis}`,
    framing ? `Framing: ${framing}` : null,
    `\nEntries:\n${entryList}`,
  ].filter(Boolean) as string[]

  const params: MessageParams = {
    model: MODEL,
    max_tokens: MAX_TOKENS_FACTS,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: RESPONSE_SCHEMA },
    },
    messages: [{ role: 'user', content: userParts.join('\n') }],
  }

  const message = (await client.messages.create(
    params as Parameters<typeof client.messages.create>[0],
  )) as Anthropic.Message

  const textBlock = message.content.find((b) => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') throw new Error('No text block in response')

  const parsed: unknown = JSON.parse(textBlock.text)
  return FactsResponseSchema.parse(parsed)
}

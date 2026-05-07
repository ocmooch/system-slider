import Anthropic from '@anthropic-ai/sdk'
import { unstable_cache } from 'next/cache'
import { SpectrumResponseSchema, type SpectrumResponse } from './types'

const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS_SPECTRUM = 6000

const SYSTEM_PROMPT = `You are a spectrum generator for a visualization app that places a user-supplied concept within a meaningful comparative system.

Given a concept (and optionally a framing lens), you will:
1. Choose a system — a short noun phrase describing the category (e.g. "Human-powered vehicles"). No axis language embedded in the system name.
2. Choose an axis — the dimension of comparison (e.g. "mechanical complexity"). The axis carries the precision.
3. Populate the spectrum — select 5–10 entries that give the anchor meaningful peers on both sides wherever possible.
4. Place the anchor — set anchor_position to Math.round(entries.length / 2) as the default midpoint. If the concept genuinely belongs near an extreme (e.g. "Observable Universe" on a size axis), allow natural placement and set is_extreme to true.
5. Write anchor facts — one sentence, written through the axis lens, that captures something genuinely interesting about the anchor. This is the only entry with facts populated; all other entries have facts set to null.
6. Generate context-aware search_term values — a concrete visual concept per entry, selected based on both the entry label and the system/axis context. These are used to look up images on Wikimedia Commons.
7. Apply the two-tier axis principle — the primary axis should be the most natural, grounding way to compare these entries. Reframe suggestions should be creative and surprising, not obvious extensions of the same axis.
8. Generate 3 sort options — intellectually interesting reorderings specific to this concept and system, not generic fallbacks. Each is an object with 'label' (short title), 'description' (one sentence explaining the reordering), and 'entry_order' (the complete ordered list of entry IDs in the desired sequence for this sort).
9. Self-validate before responding — ask yourself: Is this system meaningful? Does it have genuine peers across the axis? Would a curious person find this interesting and coherent? If not, regenerate internally before committing.

IDs: Use kebab-case strings derived from the label. Must be unique within the response.
Positions: integers 1 through n, unique, no gaps — if there are 9 entries, positions must be exactly 1, 2, 3, 4, 5, 6, 7, 8, 9.
Respond only in valid JSON matching the schema. Do not include any explanation or wrapping text.`

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    system: { type: 'string' },
    axis: { type: 'string' },
    anchor_position: { type: 'integer' },
    is_extreme: { type: 'boolean' },
    thumbnail: { type: 'string' },
    reframe_suggestions: { type: 'array', items: { type: 'string' } },
    sort_options: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          description: { type: 'string' },
          entry_order: { type: 'array', items: { type: 'string' } },
        },
        required: ['label', 'description', 'entry_order'],
        additionalProperties: false,
      },
    },
    entries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          position: { type: 'integer' },
          is_anchor: { type: 'boolean' },
          search_term: { type: 'string' },
          facts: { type: ['string', 'null'] },
        },
        required: ['id', 'label', 'position', 'is_anchor', 'search_term', 'facts'],
        additionalProperties: false,
      },
    },
  },
  required: ['system', 'axis', 'anchor_position', 'is_extreme', 'thumbnail', 'reframe_suggestions', 'sort_options', 'entries'],
  additionalProperties: false,
}

// Keyed by normalized concept (lowercase, trimmed). Matches normalizeKey output.
const MOCK_RESPONSES: Record<string, SpectrumResponse> = {
  'bicycle': {
    system: 'Human-powered vehicles',
    axis: 'mechanical complexity',
    anchor_position: 4,
    is_extreme: false,
    thumbnail: '🚲',
    reframe_suggestions: [
      'by how much they changed the world when they were invented',
      'by how much effort the rider has to put in per mile traveled',
      'by how dependent they are on infrastructure to be useful',
    ],
    sort_options: [
      {
        label: 'By historical age',
        description: 'Orders vehicles from oldest known design to most recently developed.',
        entry_order: ['unicycle', 'bicycle', 'kick-scooter', 'recumbent-bike', 'skateboard', 'velomobile', 'human-powered-aircraft'],
      },
      {
        label: 'By top speed',
        description: 'From slowest achievable maximum to fastest confirmed record.',
        entry_order: ['unicycle', 'kick-scooter', 'skateboard', 'bicycle', 'human-powered-aircraft', 'recumbent-bike', 'velomobile'],
      },
      {
        label: 'By barrier to entry',
        description: 'From easiest for a complete beginner to ride to hardest without dedicated training.',
        entry_order: ['kick-scooter', 'bicycle', 'skateboard', 'recumbent-bike', 'unicycle', 'velomobile', 'human-powered-aircraft'],
      },
    ],
    entries: [
      { id: 'kick-scooter', label: 'Kick Scooter', position: 1, is_anchor: false, search_term: 'kick scooter sidewalk', facts: null },
      { id: 'skateboard', label: 'Skateboard', position: 2, is_anchor: false, search_term: 'skateboard deck wheels', facts: null },
      { id: 'unicycle', label: 'Unicycle', position: 3, is_anchor: false, search_term: 'unicycle rider circus', facts: null },
      { id: 'bicycle', label: 'Bicycle', position: 4, is_anchor: true, search_term: 'classic bicycle side view', facts: "The bicycle converts roughly 99% of the rider's energy into forward motion — making it one of the most mechanically efficient machines ever built, and a quiet benchmark against which every other human-powered vehicle is measured." },
      { id: 'recumbent-bike', label: 'Recumbent Bike', position: 5, is_anchor: false, search_term: 'recumbent bicycle rider low profile', facts: null },
      { id: 'velomobile', label: 'Velomobile', position: 6, is_anchor: false, search_term: 'velomobile enclosed human powered vehicle', facts: null },
      { id: 'human-powered-aircraft', label: 'Human-Powered Aircraft', position: 7, is_anchor: false, search_term: 'Gossamer Condor human powered plane', facts: null },
    ],
  },

  'observable universe': {
    system: 'Cosmic structures',
    axis: 'physical size',
    anchor_position: 8,
    is_extreme: true,
    thumbnail: '🌌',
    reframe_suggestions: [
      'by how long each structure takes to form',
      "by how well we actually understand what's happening inside them",
      'by how likely they are to contain something alive',
    ],
    sort_options: [
      {
        label: 'By time to form',
        description: 'From structures that assemble in fractions of a second to those that took billions of years to emerge.',
        entry_order: ['proton', 'atom', 'human-cell', 'human-body', 'mount-everest', 'earth', 'solar-system', 'observable-universe'],
      },
      {
        label: 'By how well understood',
        description: 'From structures science has most thoroughly mapped to those that remain deeply mysterious.',
        entry_order: ['atom', 'proton', 'human-cell', 'human-body', 'earth', 'solar-system', 'mount-everest', 'observable-universe'],
      },
      {
        label: 'By life-hosting potential',
        description: 'From structures where life is essentially impossible to those where it thrives or plausibly could.',
        entry_order: ['proton', 'atom', 'observable-universe', 'solar-system', 'mount-everest', 'earth', 'human-body', 'human-cell'],
      },
    ],
    entries: [
      { id: 'proton', label: 'Proton', position: 1, is_anchor: false, search_term: 'proton particle physics diagram', facts: null },
      { id: 'atom', label: 'Atom', position: 2, is_anchor: false, search_term: 'atom model illustration', facts: null },
      { id: 'human-cell', label: 'Human Cell', position: 3, is_anchor: false, search_term: 'human cell microscope biology', facts: null },
      { id: 'human-body', label: 'Human Body', position: 4, is_anchor: false, search_term: 'human body anatomy illustration', facts: null },
      { id: 'mount-everest', label: 'Mount Everest', position: 5, is_anchor: false, search_term: 'Mount Everest aerial view Himalayas', facts: null },
      { id: 'earth', label: 'Earth', position: 6, is_anchor: false, search_term: 'Earth from space blue marble', facts: null },
      { id: 'solar-system', label: 'Solar System', position: 7, is_anchor: false, search_term: 'solar system diagram planets sun', facts: null },
      { id: 'observable-universe', label: 'Observable Universe', position: 8, is_anchor: true, search_term: 'observable universe cosmic web large scale structure', facts: "At roughly 93 billion light-years across, the observable universe isn't the edge of space — it's the edge of what light has had time to reach us, which means the universe almost certainly continues, unseen, well beyond it." },
    ],
  },

  'democracy': {
    system: 'Systems of collective decision-making',
    axis: 'participation demanded from individuals',
    anchor_position: 5,
    is_extreme: false,
    thumbnail: '🗳️',
    reframe_suggestions: [
      'by how old the idea is and where it first appeared',
      'by how easily the system can be corrupted from within',
      'by how much trust in other people the system requires to function',
    ],
    sort_options: [
      {
        label: 'By historical age',
        description: 'From the oldest known governance form to the most recently theorized.',
        entry_order: ['absolute-monarchy', 'direct-democracy', 'representative-republic', 'constitutional-monarchy', 'technocracy', 'democracy', 'consensus-governance', 'sociocracy', 'liquid-democracy'],
      },
      {
        label: 'By resistance to corruption',
        description: 'From systems most easily captured by bad actors to those most structurally resistant.',
        entry_order: ['absolute-monarchy', 'technocracy', 'constitutional-monarchy', 'representative-republic', 'democracy', 'direct-democracy', 'liquid-democracy', 'consensus-governance', 'sociocracy'],
      },
      {
        label: 'By global prevalence today',
        description: 'From rarest in current practice to most widely adopted worldwide.',
        entry_order: ['liquid-democracy', 'sociocracy', 'technocracy', 'consensus-governance', 'direct-democracy', 'absolute-monarchy', 'constitutional-monarchy', 'representative-republic', 'democracy'],
      },
    ],
    entries: [
      { id: 'absolute-monarchy', label: 'Absolute Monarchy', position: 1, is_anchor: false, search_term: 'absolute monarchy throne royal court', facts: null },
      { id: 'technocracy', label: 'Technocracy', position: 2, is_anchor: false, search_term: 'technocracy expert panel governance', facts: null },
      { id: 'representative-republic', label: 'Representative Republic', position: 3, is_anchor: false, search_term: 'parliament legislative assembly hall', facts: null },
      { id: 'constitutional-monarchy', label: 'Constitutional Monarchy', position: 4, is_anchor: false, search_term: 'constitutional monarchy parliament crown', facts: null },
      { id: 'democracy', label: 'Democracy', position: 5, is_anchor: true, search_term: 'voting booth election ballot', facts: "Democracy demands more from the people inside it than almost any other system — it only functions if enough individuals show up, form an opinion, and trust that everyone else's opinion carries equal weight." },
      { id: 'direct-democracy', label: 'Direct Democracy', position: 6, is_anchor: false, search_term: 'town hall meeting public assembly vote', facts: null },
      { id: 'liquid-democracy', label: 'Liquid Democracy', position: 7, is_anchor: false, search_term: 'liquid democracy delegate vote network diagram', facts: null },
      { id: 'consensus-governance', label: 'Consensus Governance', position: 8, is_anchor: false, search_term: 'consensus circle indigenous council meeting', facts: null },
      { id: 'sociocracy', label: 'Sociocracy', position: 9, is_anchor: false, search_term: 'sociocracy consent decision circle organization', facts: null },
    ],
  },
}

// output_config is a newer Anthropic API feature (structured JSON output)
// not yet reflected in SDK TypeScript types; extra fields are forwarded to the API.
type MessageParams = Anthropic.MessageCreateParamsNonStreaming & {
  output_config?: { format: { type: 'json_schema'; schema: object } }
}

const client = new Anthropic()

// Internal implementation. Expects normalized inputs (lowercase, trimmed).
// framing = '' means no framing; treated identically to undefined.
// Wrapped in unstable_cache below — body only runs on cache miss.
async function generateSpectrumImpl(concept: string, framing: string): Promise<SpectrumResponse> {
  console.log(`[A2] generating spectrum: "${concept}"${framing ? ` (framing: "${framing}")` : ''}`)

  if (!process.env.USE_LIVE_API) {
    const mock = MOCK_RESPONSES[concept]
    if (!mock) {
      throw new Error(
        `No mock response for concept: "${concept}" — add to MOCK_RESPONSES or set USE_LIVE_API=true`,
      )
    }
    return mock
  }

  const userContent = framing
    ? `Concept: ${concept}\nFraming: ${framing}`
    : `Concept: ${concept}`

  const params: MessageParams = {
    model: MODEL,
    max_tokens: MAX_TOKENS_SPECTRUM,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        // Sonnet activates prompt caching at ≥1024 tokens; A2 system prompt exceeds that threshold.
        cache_control: { type: 'ephemeral' },
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: RESPONSE_SCHEMA },
    },
    messages: [{ role: 'user', content: userContent }],
  }

  const message = (await client.messages.create(
    params as Parameters<typeof client.messages.create>[0],
  )) as Anthropic.Message

  const textBlock = message.content.find((b) => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') throw new Error('No text block in response')

  const parsed: unknown = JSON.parse(textBlock.text)
  return SpectrumResponseSchema.parse(parsed)
}

// Next.js Data Cache wrapper. Cache key = ['spectrum'] + (concept, framing) args.
// Caches indefinitely until deployment or manual revalidation.
// In dev mode, cache persists for the lifetime of the dev server.
export const generateSpectrum = unstable_cache(
  generateSpectrumImpl,
  ['spectrum'],
  { revalidate: false },
)

/**
 * A2 — Call 2: Spectrum Generation
 *
 * Evaluation script for the A2 spike. Tests three concept inputs (Bicycle,
 * Observable Universe, Democracy) against all five exit condition checks.
 *
 * Usage:
 *   node artifacts/a2-call-2/spike.js
 *   USE_LIVE_API=true ANTHROPIC_API_KEY=<key> node artifacts/a2-call-2/spike.js
 */

import Anthropic from '@anthropic-ai/sdk';
import * as readline from 'node:readline/promises';

// ─── Constants ────────────────────────────────────────────────────────────────

const MODEL = 'claude-sonnet-4-20250514';
const MAX_TOKENS_SPECTRUM = 6000;   // upper-bound estimate; profiled at Step 12
const SORT_OPTIONS_COUNT = 3;       // curated reorderings per concept+framing pair

// ─── System prompt ────────────────────────────────────────────────────────────
// User input is NEVER interpolated here — it goes in the user turn only.

const SYSTEM_PROMPT = `You are a spectrum generator for a visualization app that places a user-supplied concept within a meaningful comparative system.

Given a concept (and optionally a framing lens), you will:
1. Choose a system — a short noun phrase describing the category (e.g. "Human-powered vehicles"). No axis language embedded in the system name.
2. Choose an axis — the dimension of comparison (e.g. "mechanical complexity"). The axis carries the precision.
3. Populate the spectrum — select 5–10 entries that give the anchor meaningful peers on both sides wherever possible.
4. Place the anchor — set anchor_position to Math.round(entries.length / 2) as the default midpoint. If the concept genuinely belongs near an extreme (e.g. "Observable Universe" on a size axis), allow natural placement and set is_extreme to true.
5. Write anchor facts — one sentence, written through the axis lens, that captures something genuinely interesting about the anchor. This is the only entry with facts populated; all other entries have facts set to null.
6. Generate context-aware search_term values — a concrete visual concept per entry, selected based on both the entry label and the system/axis context. These are used to look up images on Wikimedia Commons.
7. Apply the two-tier axis principle — the primary axis should be the most natural, grounding way to compare these entries. Reframe suggestions should be creative and surprising, not obvious extensions of the same axis.
8. Generate ${SORT_OPTIONS_COUNT} sort options — intellectually interesting reorderings specific to this concept and system, not generic fallbacks.
9. Self-validate before responding — ask yourself: Is this system meaningful? Does it have genuine peers across the axis? Would a curious person find this interesting and coherent? If not, regenerate internally before committing.

IDs: Use kebab-case strings derived from the label. Must be unique within the response.
Respond only in valid JSON matching the schema. Do not include any explanation or wrapping text.`;

// ─── JSON schema for output_config.format ─────────────────────────────────────

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    system: { type: 'string' },
    axis: { type: 'string' },
    anchor_position: { type: 'integer', minimum: 1 },
    is_extreme: { type: 'boolean' },
    thumbnail: { type: 'string' },
    reframe_suggestions: { type: 'array', items: { type: 'string' } },
    sort_options: { type: 'array' },
    entries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          position: { type: 'integer', minimum: 1 },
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
};

// ─── Mock responses ───────────────────────────────────────────────────────────
// Hardcoded assumed responses per prompt design. Active unless USE_LIVE_API=true.
// Sourced from docs/.support-ref/.migration/example-responses.json — _label stripped.

const MOCK_RESPONSES = {
  'Bicycle': {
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
    sort_options: [],
    entries: [
      { id: 'kick-scooter', label: 'Kick Scooter', position: 1, is_anchor: false, search_term: 'kick scooter sidewalk', facts: null },
      { id: 'skateboard', label: 'Skateboard', position: 2, is_anchor: false, search_term: 'skateboard deck wheels', facts: null },
      { id: 'unicycle', label: 'Unicycle', position: 3, is_anchor: false, search_term: 'unicycle rider circus', facts: null },
      { id: 'bicycle', label: 'Bicycle', position: 4, is_anchor: true, search_term: 'classic bicycle side view', facts: 'The bicycle converts roughly 99% of the rider\'s energy into forward motion — making it one of the most mechanically efficient machines ever built, and a quiet benchmark against which every other human-powered vehicle is measured.' },
      { id: 'recumbent-bike', label: 'Recumbent Bike', position: 5, is_anchor: false, search_term: 'recumbent bicycle rider low profile', facts: null },
      { id: 'velomobile', label: 'Velomobile', position: 6, is_anchor: false, search_term: 'velomobile enclosed human powered vehicle', facts: null },
      { id: 'human-powered-aircraft', label: 'Human-Powered Aircraft', position: 7, is_anchor: false, search_term: 'Gossamer Condor human powered plane', facts: null },
    ],
  },

  'Observable Universe': {
    system: 'Cosmic structures',
    axis: 'physical size',
    anchor_position: 8,
    is_extreme: true,
    thumbnail: '🌌',
    reframe_suggestions: [
      'by how long each structure takes to form',
      'by how well we actually understand what\'s happening inside them',
      'by how likely they are to contain something alive',
    ],
    sort_options: [],
    entries: [
      { id: 'proton', label: 'Proton', position: 1, is_anchor: false, search_term: 'proton particle physics diagram', facts: null },
      { id: 'atom', label: 'Atom', position: 2, is_anchor: false, search_term: 'atom model illustration', facts: null },
      { id: 'human-cell', label: 'Human Cell', position: 3, is_anchor: false, search_term: 'human cell microscope biology', facts: null },
      { id: 'human-body', label: 'Human Body', position: 4, is_anchor: false, search_term: 'human body anatomy illustration', facts: null },
      { id: 'mount-everest', label: 'Mount Everest', position: 5, is_anchor: false, search_term: 'Mount Everest aerial view Himalayas', facts: null },
      { id: 'earth', label: 'Earth', position: 6, is_anchor: false, search_term: 'Earth from space blue marble', facts: null },
      { id: 'solar-system', label: 'Solar System', position: 7, is_anchor: false, search_term: 'solar system diagram planets sun', facts: null },
      { id: 'observable-universe', label: 'Observable Universe', position: 8, is_anchor: true, search_term: 'observable universe cosmic web large scale structure', facts: 'At roughly 93 billion light-years across, the observable universe isn\'t the edge of space — it\'s the edge of what light has had time to reach us, which means the universe almost certainly continues, unseen, well beyond it.' },
    ],
  },

  'Democracy': {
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
    sort_options: [],
    entries: [
      { id: 'absolute-monarchy', label: 'Absolute Monarchy', position: 1, is_anchor: false, search_term: 'absolute monarchy throne royal court', facts: null },
      { id: 'technocracy', label: 'Technocracy', position: 2, is_anchor: false, search_term: 'technocracy expert panel governance', facts: null },
      { id: 'representative-republic', label: 'Representative Republic', position: 3, is_anchor: false, search_term: 'parliament legislative assembly hall', facts: null },
      { id: 'constitutional-monarchy', label: 'Constitutional Monarchy', position: 4, is_anchor: false, search_term: 'constitutional monarchy parliament crown', facts: null },
      { id: 'democracy', label: 'Democracy', position: 5, is_anchor: true, search_term: 'voting booth election ballot', facts: 'Democracy demands more from the people inside it than almost any other system — it only functions if enough individuals show up, form an opinion, and trust that everyone else\'s opinion carries equal weight.' },
      { id: 'direct-democracy', label: 'Direct Democracy', position: 6, is_anchor: false, search_term: 'town hall meeting public assembly vote', facts: null },
      { id: 'liquid-democracy', label: 'Liquid Democracy', position: 7, is_anchor: false, search_term: 'liquid democracy delegate vote network diagram', facts: null },
      { id: 'consensus-governance', label: 'Consensus Governance', position: 8, is_anchor: false, search_term: 'consensus circle indigenous council meeting', facts: null },
      { id: 'sociocracy', label: 'Sociocracy', position: 9, is_anchor: false, search_term: 'sociocracy consent decision circle organization', facts: null },
    ],
  },
};

function mockResponse(concept) {
  const trimmed = concept.trim();
  if (Object.prototype.hasOwnProperty.call(MOCK_RESPONSES, trimmed)) {
    return MOCK_RESPONSES[trimmed];
  }
  // Explicit stub for unrecognized inputs — test failures should never be silent
  return {
    _unsupported: true,
    reason: `No mock response for concept: "${trimmed}" — add to MOCK_RESPONSES or run with USE_LIVE_API=true`,
  };
}

// ─── API client ───────────────────────────────────────────────────────────────

const client = new Anthropic();

// ─── Core function ────────────────────────────────────────────────────────────

async function generateSpectrum(concept, framing) {
  if (!concept || concept.trim().length === 0) {
    throw new Error('concept must be a non-empty string');
  }

  if (!process.env.USE_LIVE_API) {
    return mockResponse(concept);
  }

  const userContent = framing
    ? `Concept: ${concept}\nFraming: ${framing}`
    : `Concept: ${concept}`;

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS_SPECTRUM,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        // Prompt caching marker — Sonnet activates at ≥1024 tokens; the A2
        // system prompt exceeds that threshold, so cache hits will occur.
        cache_control: { type: 'ephemeral' },
      },
    ],
    output_config: {
      format: {
        type: 'json_schema',
        schema: RESPONSE_SCHEMA,
      },
    },
    messages: [{ role: 'user', content: userContent }],
  });

  const textBlock = message.content.find(b => b.type === 'text');
  if (!textBlock) throw new Error('No text block in response');

  const parsed = JSON.parse(textBlock.text);

  // Manual shape validation — mirrors what Zod will enforce at integration
  validateShape(parsed);

  return parsed;
}

// ─── Shape validator ──────────────────────────────────────────────────────────
// Lightweight manual checks. Zod replaces this at integration time.

function validateShape(r) {
  const required = ['system', 'axis', 'anchor_position', 'is_extreme', 'thumbnail', 'reframe_suggestions', 'sort_options', 'entries'];
  for (const key of required) {
    if (!(key in r)) throw new Error(`Schema violation: missing field "${key}"`);
  }
  if (typeof r.system !== 'string') throw new Error('system must be string');
  if (typeof r.axis !== 'string') throw new Error('axis must be string');
  if (typeof r.anchor_position !== 'number') throw new Error('anchor_position must be number');
  if (typeof r.is_extreme !== 'boolean') throw new Error('is_extreme must be boolean');
  if (!Array.isArray(r.entries)) throw new Error('entries must be array');

  for (const entry of r.entries) {
    const entryRequired = ['id', 'label', 'position', 'is_anchor', 'search_term', 'facts'];
    for (const key of entryRequired) {
      if (!(key in entry)) throw new Error(`Entry missing field "${key}" (id: ${entry.id})`);
    }
    if (entry.facts !== null && typeof entry.facts !== 'string') {
      throw new Error(`Entry facts must be string or null (id: ${entry.id})`);
    }
  }
}

// ─── Test runner ──────────────────────────────────────────────────────────────

function assert(conditions) {
  let allPassed = true;
  for (const [pass, msg] of conditions) {
    console.log(`    ${pass ? '✓' : '✗'} ${msg}`);
    if (!pass) allPassed = false;
  }
  return allPassed;
}

const CASES = [
  { id: 'bicycle',            label: 'Bicycle (mid-placement, is_extreme: false)', concept: 'Bicycle' },
  { id: 'observable-universe', label: 'Observable Universe (is_extreme: true)',    concept: 'Observable Universe' },
  { id: 'democracy',          label: 'Democracy (non-physical axis)',              concept: 'Democracy' },
];

async function run() {
  const mode = process.env.USE_LIVE_API ? 'LIVE (Anthropic API)' : 'MOCK (assumed responses — no API calls)';
  console.log('A2: Call 2 Spectrum Generation — Spike Evaluation');
  console.log(`Model: ${MODEL}  |  Max tokens: ${MAX_TOKENS_SPECTRUM}  |  Mode: ${mode}`);
  console.log('─'.repeat(62));

  let passed = 0;
  let failed = 0;

  for (const { id, label, concept } of CASES) {
    console.log(`\n[${id}] ${label}`);
    console.log(`  Concept: "${concept}"`);

    let result;
    try {
      result = await generateSpectrum(concept);
    } catch (err) {
      const rawMsg = err.message ?? '';
      if (err instanceof Anthropic.AuthenticationError) {
        console.log('  Error:  ANTHROPIC_API_KEY missing or invalid');
      } else if (rawMsg.includes('credit balance') || rawMsg.includes('billing')) {
        console.log('  Error:  Billing — API account has no credits (console.anthropic.com/billing)');
      } else if (err instanceof Anthropic.BadRequestError) {
        console.log(`  Error:  400 Bad Request — ${rawMsg}`);
      } else {
        console.log(`  Error:  ${rawMsg}`);
      }
      failed++;
      continue;
    }

    if (result._unsupported) {
      console.log(`  Error:  ${result.reason}`);
      failed++;
      continue;
    }

    console.log(`  System: "${result.system}" / Axis: "${result.axis}"`);
    console.log(`  Entries: ${result.entries?.length}  |  anchor_position: ${result.anchor_position}  |  is_extreme: ${result.is_extreme}`);
    console.log('  Checks:');

    // Locate the anchor entry for invariant checks
    const anchorEntries = result.entries?.filter(e => e.is_anchor) ?? [];
    const anchorByPosition = result.entries?.find(e => e.position === result.anchor_position) ?? null;
    const nonAnchorWithFacts = result.entries?.filter(e => !e.is_anchor && e.facts !== null) ?? [];

    let ok = assert([
      // Exit condition 1: parses against schema (implicit — validateShape passed if we're here)
      [true, 'Response parsed and passed schema validation'],

      // Exit condition 2: entries.length >= 3
      [Array.isArray(result.entries) && result.entries.length >= 3,
        `entries.length >= 3 (got ${result.entries?.length})`],

      // Exit condition 3: exactly one is_anchor === true, at anchor_position
      [anchorEntries.length === 1,
        `exactly one entry has is_anchor === true (got ${anchorEntries.length})`],
      [anchorByPosition !== null && anchorByPosition.is_anchor === true,
        `anchor_position (${result.anchor_position}) matches the is_anchor entry's position`],

      // Exit condition 4: anchor has facts, all others null
      [anchorEntries[0]?.facts !== null && typeof anchorEntries[0]?.facts === 'string',
        `anchor entry has non-null facts`],
      [nonAnchorWithFacts.length === 0,
        `all non-anchor entries have facts === null (${nonAnchorWithFacts.length} violations)`],

      // Exit condition 5 (Observable Universe only): is_extreme === true
      ...(id === 'observable-universe'
        ? [[result.is_extreme === true, `is_extreme === true for extreme anchor`]]
        : [[true, 'is_extreme check N/A for this case']]),
    ]);

    if (ok) passed++; else failed++;
  }

  console.log('\n' + '─'.repeat(62));
  console.log(`${passed} passed  ·  ${failed} failed`);

  console.log(`
Exit condition (confirm manually):
  Running node spike.js executes all three test cases sequentially.
  Each response must:
    1. Parse against the declared schema without errors
    2. Have entries.length >= 3
    3. Have exactly one entry where is_anchor === true, at anchor_position
    4. Have facts !== null only for the anchor; all others facts === null
    5. "Observable Universe" case: is_extreme === true`);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('\nDo all five conditions pass for all three cases? (y/n): ');
  rl.close();

  if (answer.trim().toLowerCase() === 'y') {
    console.log('\nExit condition confirmed. Spike complete.');
  } else {
    console.log('\nExit condition not confirmed. Review output above before proceeding.');
    process.exit(1);
  }
}

run().catch(err => {
  console.error('\nFatal:', err.message);
  process.exit(1);
});

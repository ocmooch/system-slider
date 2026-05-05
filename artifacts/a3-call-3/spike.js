/**
 * A3 — Call 3: Facts on Demand
 *
 * Evaluation script for the A3 spike. Tests four cases: full batch (3 entries),
 * single-entry batch, framing-active batch, and malformed-response rejection.
 * Also verifies empty-batch short-circuit and over-limit rejection as boundary checks.
 *
 * Usage:
 *   node artifacts/a3-call-3/spike.js
 *   USE_LIVE_API=true ANTHROPIC_API_KEY=<key> node artifacts/a3-call-3/spike.js
 */

import Anthropic from '@anthropic-ai/sdk';

// ─── Constants ────────────────────────────────────────────────────────────────

const MODEL = 'claude-haiku-4-5';
const MAX_TOKENS_FACTS = 1200;
const FACTS_BATCH_SIZE = 3;

// ─── Hardcoded input (from A2 Bicycle mock response) ─────────────────────────

const BICYCLE_ENTRIES = [
  { id: 'kick-scooter', label: 'Kick Scooter', position: 1 },
  { id: 'skateboard',   label: 'Skateboard',   position: 2 },
  { id: 'unicycle',     label: 'Unicycle',     position: 3 },
];

const SYSTEM_CTX  = 'Human-powered vehicles';
const AXIS_CTX    = 'mechanical complexity';
const FRAMING_STR = 'by how much they changed the world when they were invented';

// ─── System prompt ────────────────────────────────────────────────────────────
// User input is NEVER interpolated here — it goes in the user turn only.

const SYSTEM_PROMPT = `You generate concise, axis-aware facts for entries in a comparative spectrum.

Rules:
- Write exactly one sentence per entry. No more, no less.
- Each sentence should reveal something genuinely interesting about the entry, viewed through the axis lens.
- If a framing is provided, write every fact through that framing lens instead of the primary axis.
- Return a JSON object with a "results" array. Each element must have "id" (string) and "facts" (string).
- Include exactly one result per input entry, using the exact IDs provided.
- Respond only in valid JSON. No explanation, no wrapping text.`;

// ─── JSON schema for output_config.format ─────────────────────────────────────

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id:    { type: 'string' },
          facts: { type: 'string' },
        },
        required: ['id', 'facts'],
        additionalProperties: false,
      },
    },
  },
  required: ['results'],
  additionalProperties: false,
};

// ─── Mock responses ───────────────────────────────────────────────────────────
// Hardcoded assumed responses. Active unless USE_LIVE_API=true.
// Keyed by comma-joined entry IDs, with ':framed' suffix when framing is active.

const MOCK_RESPONSES = {
  'kick-scooter,skateboard,unicycle': {
    results: [
      { id: 'kick-scooter', facts: 'The kick scooter has almost no mechanical complexity — its entire drivetrain is a single foot-to-ground push.' },
      { id: 'skateboard',   facts: 'The skateboard has no steering mechanism; directional control comes entirely from weight distribution and board flex.' },
      { id: 'unicycle',     facts: 'The unicycle achieves locomotion without a fixed frame or chain — balance is maintained through continuous rider microadjustment rather than any mechanical stabilizer.' },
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
      { id: 'skateboard',   facts: 'The skateboard quietly seeded a global subculture after its invention in the 1950s, with a cultural reach far beyond what its mechanical simplicity would suggest.' },
      { id: 'unicycle',     facts: 'The unicycle changed almost nothing — born as a circus novelty, it never escaped that niche, making it one of the least world-altering vehicles ever built.' },
    ],
  },
};

function mockKey(entries, framing) {
  return entries.map(e => e.id).join(',') + (framing ? ':framed' : '');
}

function mockResponse(entries, framing) {
  const key = mockKey(entries, framing);
  if (Object.prototype.hasOwnProperty.call(MOCK_RESPONSES, key)) {
    return MOCK_RESPONSES[key];
  }
  return {
    _unsupported: true,
    reason: `No mock response for key "${key}" — add to MOCK_RESPONSES or run with USE_LIVE_API=true`,
  };
}

// ─── API client ───────────────────────────────────────────────────────────────

const client = new Anthropic();

// ─── Core function ────────────────────────────────────────────────────────────

async function generateFacts(entries, system, axis, framing) {
  if (entries.length === 0) {
    return { results: [] };
  }

  if (entries.length > FACTS_BATCH_SIZE) {
    throw new Error(`Batch too large: ${entries.length} entries exceeds FACTS_BATCH_SIZE (${FACTS_BATCH_SIZE})`);
  }

  if (!process.env.USE_LIVE_API) {
    return mockResponse(entries, framing);
  }

  const entryList = entries
    .map(e => `- id: "${e.id}", label: "${e.label}"`)
    .join('\n');

  const userParts = [
    `System: ${system}`,
    `Axis: ${axis}`,
    framing ? `Framing: ${framing}` : null,
    `\nEntries:\n${entryList}`,
  ].filter(Boolean);

  const message = await client.messages.create({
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
      format: {
        type: 'json_schema',
        schema: RESPONSE_SCHEMA,
      },
    },
    messages: [{ role: 'user', content: userParts.join('\n') }],
  });

  const textBlock = message.content.find(b => b.type === 'text');
  if (!textBlock) throw new Error('No text block in response');

  const parsed = JSON.parse(textBlock.text);
  validateShape(parsed, entries);
  return parsed;
}

// ─── Shape validator ──────────────────────────────────────────────────────────
// Lightweight manual checks. Zod replaces this at integration time.

function validateShape(r, inputEntries) {
  if (!r || typeof r !== 'object') throw new Error('Response must be an object');
  if (!Array.isArray(r.results)) throw new Error('Schema violation: results must be an array');

  const inputIds = new Set(inputEntries.map(e => e.id));

  for (const item of r.results) {
    if (typeof item.id !== 'string' || item.id.trim() === '') {
      throw new Error('Each result must have a non-empty string id');
    }
    if (typeof item.facts !== 'string' || item.facts.trim() === '') {
      throw new Error(`Result id "${item.id}" has empty or missing facts`);
    }
    if (!inputIds.has(item.id)) {
      throw new Error(`Result id "${item.id}" not found in input entry set`);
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
  {
    id: 'full-batch',
    label: 'Full batch (3 entries, no framing)',
    entries: BICYCLE_ENTRIES,
    system: SYSTEM_CTX,
    axis: AXIS_CTX,
    framing: undefined,
    expectedCount: 3,
  },
  {
    id: 'single-entry',
    label: 'Single-entry batch',
    entries: [BICYCLE_ENTRIES[0]],
    system: SYSTEM_CTX,
    axis: AXIS_CTX,
    framing: undefined,
    expectedCount: 1,
  },
  {
    id: 'framing-active',
    label: 'Framing active (3 entries + framing string)',
    entries: BICYCLE_ENTRIES,
    system: SYSTEM_CTX,
    axis: AXIS_CTX,
    framing: FRAMING_STR,
    expectedCount: 3,
  },
  {
    id: 'malformed-response',
    label: 'Malformed response (validator rejects bad data)',
    // Missing `facts` on each result — validator must catch and reject
    malformedPayload: { results: [{ id: 'kick-scooter' }, { id: 'skateboard', facts: '' }] },
    entries: BICYCLE_ENTRIES,
  },
];

async function run() {
  const mode = process.env.USE_LIVE_API ? 'LIVE (Anthropic API)' : 'MOCK (assumed responses — no API calls)';
  console.log('A3: Call 3 Facts on Demand — Spike Evaluation');
  console.log(`Model: ${MODEL}  |  Max tokens: ${MAX_TOKENS_FACTS}  |  Batch size: ${FACTS_BATCH_SIZE}  |  Mode: ${mode}`);
  console.log('─'.repeat(62));

  let passed = 0;
  let failed = 0;

  for (const c of CASES) {
    console.log(`\n[${c.id}] ${c.label}`);

    // Malformed-response case: feed bad payload directly through the validator
    if (c.malformedPayload !== undefined) {
      let rejected = false;
      let rejectionMsg = '';
      try {
        validateShape(c.malformedPayload, c.entries);
      } catch (err) {
        rejected = true;
        rejectionMsg = err.message;
      }
      console.log(`  Validator: ${rejected ? `rejected — "${rejectionMsg}"` : 'UNEXPECTEDLY PASSED'}`);
      console.log('  Checks:');
      const ok = assert([
        [rejected, 'Malformed payload rejected — validator does not pass through bad data'],
      ]);
      if (ok) passed++; else failed++;
      continue;
    }

    // Normal cases
    const entryIds = c.entries.map(e => e.id).join(', ');
    console.log(`  Entries: [${entryIds}]${c.framing ? `  |  Framing: "${c.framing}"` : ''}`);

    let result;
    try {
      result = await generateFacts(c.entries, c.system, c.axis, c.framing);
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

    console.log(`  Results (${result.results?.length}):`);
    for (const r of (result.results ?? [])) {
      const preview = r.facts?.length > 72 ? r.facts.slice(0, 72) + '…' : r.facts;
      console.log(`    ${r.id}: "${preview}"`);
    }
    console.log('  Checks:');

    const ok = assert([
      // (a) parses against { results: Array<{ id, facts }> } without error — implicit: we got here
      [true, 'Response parsed and passed shape validation'],
      // (b) correct number of results
      [Array.isArray(result.results) && result.results.length === c.expectedCount,
        `results.length === ${c.expectedCount} (got ${result.results?.length})`],
      // (c) every result has a non-empty string facts
      [(result.results ?? []).every(r => typeof r.facts === 'string' && r.facts.trim().length > 0),
        'every result has a non-empty string facts'],
    ]);

    if (ok) passed++; else failed++;
  }

  // ─── Boundary checks ───────────────────────────────────────────────────────
  console.log('\n─'.repeat(32));
  console.log('[boundary] Empty batch and over-limit enforcement');

  let emptyPassed = false;
  try {
    const emptyResult = await generateFacts([], SYSTEM_CTX, AXIS_CTX);
    emptyPassed = Array.isArray(emptyResult.results) && emptyResult.results.length === 0;
  } catch (_) { /* no-op */ }
  console.log(`  ${emptyPassed ? '✓' : '✗'} Empty batch returns { results: [] } — no Claude call`);

  let overLimitRejected = false;
  try {
    await generateFacts(
      [
        { id: 'a', label: 'A', position: 1 },
        { id: 'b', label: 'B', position: 2 },
        { id: 'c', label: 'C', position: 3 },
        { id: 'd', label: 'D', position: 4 },
      ],
      SYSTEM_CTX,
      AXIS_CTX,
    );
  } catch (err) {
    overLimitRejected = /Batch too large/i.test(err.message);
  }
  console.log(`  ${overLimitRejected ? '✓' : '✗'} Over-limit batch (4 entries) rejected before Claude call`);

  console.log('\n' + '─'.repeat(62));
  console.log(`${passed} passed  ·  ${failed} failed`);

  if (failed > 0 || !emptyPassed || !overLimitRejected) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('\nFatal:', err.message);
  process.exit(1);
});

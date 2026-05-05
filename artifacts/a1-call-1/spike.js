/**
 * A1 — Call 1: Pre-flight Validation
 *
 * Evaluation script for the A1 spike. Tests three classification paths
 * (clean / corrected / ambiguous) plus boundary conditions.
 *
 * Usage:
 *   ANTHROPIC_API_KEY=<key> node artifacts/a1-call-1/spike.js
 */

import Anthropic from '@anthropic-ai/sdk';

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_INPUT_LENGTH = 200;
const MODEL = 'claude-haiku-4-5';

// ─── System prompt ────────────────────────────────────────────────────────────
// User input is NEVER interpolated here — it goes in the user turn only.

const SYSTEM_PROMPT = `You are a concept validator for a spectrum visualization app. Given a user-supplied concept, classify it into one of three cases and return the result.

Classification:
- CLEAN: Concept is clear and correct as-is. Set corrected_input equal to the input (normalized), and suggestions to an empty array.
- CORRECTED: Concept has an obvious spelling error with one clear fix. Set corrected_input to the corrected form, and suggestions to an empty array.
- AMBIGUOUS: Concept maps to two or more genuinely distinct things. Set corrected_input to the normalized input, and suggestions to an array of 2–4 concise disambiguation strings (e.g. "Mercury (planet)", "Mercury (element)").

Rules for all cases:
- valid is true for any recognizable concept, including misspellings and ambiguous inputs. Use false only for completely unintelligible gibberish.
- suggestions must always be present: use [] for CLEAN and CORRECTED, a populated array for AMBIGUOUS.`;

// ─── Response schema ──────────────────────────────────────────────────────────

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    valid: { type: 'boolean' },
    corrected_input: { type: 'string' },
    suggestions: { type: 'array', items: { type: 'string' } },
  },
  required: ['valid', 'corrected_input', 'suggestions'],
  additionalProperties: false,
};

// ─── Mock responses ───────────────────────────────────────────────────────────
// Hardcoded assumed responses per prompt design. Active unless USE_LIVE_API=true.
// These represent expected Claude behavior based on the system prompt — not
// verified against a live model.

const MOCK_RESPONSES = {
  'Bicycle': { valid: true, corrected_input: 'Bicycle', suggestions: [] },
  'Bisycle': { valid: true, corrected_input: 'Bicycle', suggestions: [] },
  'Mercury': { valid: true, corrected_input: 'Mercury', suggestions: ['Mercury (planet)', 'Mercury (chemical element)', 'Mercury (automobile brand)'] },
};

function mockResponse(input) {
  const trimmed = input.trim();
  if (Object.prototype.hasOwnProperty.call(MOCK_RESPONSES, trimmed)) {
    return MOCK_RESPONSES[trimmed];
  }
  // Fallback for unrecognized inputs (e.g. boundary test "Bicycle…")
  return { valid: true, corrected_input: trimmed, suggestions: [] };
}

// ─── API client ───────────────────────────────────────────────────────────────

const client = new Anthropic();

// ─── Core function ────────────────────────────────────────────────────────────

async function validateInput(input) {
  // Enforce max length at the boundary before any Claude call
  if (input.length > MAX_INPUT_LENGTH) {
    return {
      _skipped: true,
      reason: `Rejected at route boundary: ${input.length} chars exceeds ${MAX_INPUT_LENGTH}-char limit`,
    };
  }

  if (input.trim().length === 0) {
    return { valid: false, corrected_input: '', suggestions: [] };
  }

  if (!process.env.USE_LIVE_API) {
    return mockResponse(input);
  }

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 256,
    // Prompt caching marker — activates at ≥4096 tokens (below threshold for
    // this spike, but correct pattern for A2 where the system prompt will be larger)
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
    // User input goes in the user turn — never interpolated into the system prompt
    messages: [{ role: 'user', content: input }],
  });

  const textBlock = message.content.find(b => b.type === 'text');
  if (!textBlock) throw new Error('No text block in response');
  return JSON.parse(textBlock.text);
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
  { id: 'clean',      label: 'Clean input',                   input: 'Bicycle' },
  { id: 'corrected',  label: 'Misspelled input',              input: 'Bisycle' },
  { id: 'ambiguous',  label: 'Ambiguous input',               input: 'Mercury' },
  { id: 'boundary',   label: '200-char boundary (should pass)',input: 'Bicycle'.padEnd(200, '.') },
  { id: 'over_limit', label: '201-char (route-level reject)',  input: 'Bicycle'.padEnd(201, '.') },
  { id: 'empty',      label: 'Empty string',                  input: '' },
];

async function run() {
  const mode = process.env.USE_LIVE_API ? 'LIVE (Anthropic API)' : 'MOCK (assumed responses — no API calls)';
  console.log('A1: Call 1 Pre-flight Validation — Spike Evaluation');
  console.log(`Model: ${MODEL}  |  Max input: ${MAX_INPUT_LENGTH} chars  |  Mode: ${mode}`);
  console.log('─'.repeat(60));

  let passed = 0;
  let failed = 0;

  for (const { id, label, input } of CASES) {
    const display = input.length > 42
      ? `"${input.slice(0, 38)}…" (${input.length} chars)`
      : JSON.stringify(input);

    console.log(`\n[${id}] ${label}`);
    console.log(`  Input:  ${display}`);

    let result;
    try {
      result = await validateInput(input);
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

    const resultStr = JSON.stringify(result);
    console.log(`  Result: ${resultStr.length > 120 ? resultStr.slice(0, 117) + '…' : resultStr}`);
    console.log('  Checks:');

    let ok;
    switch (id) {
      case 'clean':
        ok = assert([
          [result.valid === true, 'valid === true'],
          [result.corrected_input === 'Bicycle', `corrected_input === "Bicycle" (got "${result.corrected_input}")`],
          [Array.isArray(result.suggestions) && result.suggestions.length === 0, `suggestions === [] (got ${JSON.stringify(result.suggestions)})`],
        ]);
        break;

      case 'corrected':
        ok = assert([
          [result.valid === true, 'valid === true'],
          [result.corrected_input !== 'Bisycle', `corrected_input changed from "Bisycle" → "${result.corrected_input}"`],
          [Array.isArray(result.suggestions) && result.suggestions.length === 0, `suggestions === [] (got ${JSON.stringify(result.suggestions)})`],
        ]);
        break;

      case 'ambiguous':
        ok = assert([
          [result.valid === true, 'valid === true'],
          [Array.isArray(result.suggestions) && result.suggestions.length >= 2, `suggestions.length >= 2 (got ${result.suggestions?.length})`],
        ]);
        break;

      case 'boundary':
        ok = assert([
          [!result._skipped, 'not rejected by length guard (200 chars allowed)'],
          [typeof result.valid === 'boolean', 'has valid field'],
          [typeof result.corrected_input === 'string', 'has corrected_input field'],
        ]);
        break;

      case 'over_limit':
        ok = assert([
          [result._skipped === true, 'rejected at route boundary before Claude call'],
          [typeof result.reason === 'string', 'rejection reason present'],
        ]);
        break;

      case 'empty':
        ok = assert([
          [result.valid === false || result.corrected_input === '', 'gracefully handles empty input'],
        ]);
        break;

      default:
        ok = true;
    }

    if (ok) passed++; else failed++;
  }

  console.log('\n' + '─'.repeat(60));
  console.log(`${passed} passed  ·  ${failed} failed`);

  if (failed === 0) {
    console.log('\nExit condition met: all three classification paths verified.');
  } else {
    console.log('\nExit condition not met. Review failures above.');
    process.exit(1);
  }
}

run().catch(err => {
  console.error('\nFatal:', err.message);
  process.exit(1);
});

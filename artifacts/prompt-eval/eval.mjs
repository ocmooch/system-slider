/**
 * Step 12 — Prompt Engineering Evaluation
 *
 * Tests A1 (validate) and A2 (spectrum) prompts against the live Anthropic API.
 * Reports: schema compliance, automated quality checks, token usage, and raw
 * output for manual review.
 *
 * Iteration workflow:
 *   1. Edit A1_SYSTEM_PROMPT or A2_SYSTEM_PROMPT below to test a variation.
 *   2. Run: USE_LIVE_API=true node artifacts/prompt-eval/eval.mjs
 *   3. Review output. Adjust prompts and repeat.
 *   4. When satisfied, copy the winning prompt back to the production file.
 *      A1 → lib/validate/validate.ts:SYSTEM_PROMPT
 *      A2 → lib/spectrum/generate.ts:SYSTEM_PROMPT
 *
 * Usage:
 *   # Dry-run (no API calls — prints prompts and test plan):
 *   node artifacts/prompt-eval/eval.mjs
 *
 *   # Live evaluation (API key loaded from .env.local automatically):
 *   USE_LIVE_API=true node artifacts/prompt-eval/eval.mjs
 *
 *   # A2 only (skip A1):
 *   USE_LIVE_API=true SKIP_A1=true node artifacts/prompt-eval/eval.mjs
 *
 *   # A1 only:
 *   USE_LIVE_API=true SKIP_A2=true node artifacts/prompt-eval/eval.mjs
 *
 * Key handling: ANTHROPIC_API_KEY is auto-loaded from .env.local at the project
 * root. Never pass the key on the command line — it would appear in shell history.
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import Anthropic from '@anthropic-ai/sdk';

// ─── Load .env.local ──────────────────────────────────────────────────────────
// Reads ANTHROPIC_API_KEY (and any other vars) from .env.local at the project
// root. Does not override variables already set in the shell environment.
// Never pass the key on the CLI — shell history is not a safe store.

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '../../.env.local');
try {
  const envContent = readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.+)$/);
    if (match && !Object.prototype.hasOwnProperty.call(process.env, match[1])) {
      process.env[match[1]] = match[2].trim();
    }
  }
} catch {
  // .env.local not present — rely on environment variables already set
}

// ─── Client ───────────────────────────────────────────────────────────────────

const client = new Anthropic();

// ─── A1 — Pre-flight validation ───────────────────────────────────────────────
// Copy of lib/validate/validate.ts:SYSTEM_PROMPT
// Edit here to test variations. Copy winning prompt back to validate.ts.

const A1_MODEL = 'claude-haiku-4-5-20251001';
const A1_MAX_TOKENS = 256;

const A1_SYSTEM_PROMPT = `You are a pre-flight input validator for a concept visualization app. Users submit a concept name they want to explore.

Classify the input as one of: CLEAN, CORRECTED, AMBIGUOUS, or GIBBERISH. Apply the rules in this order:

1. GIBBERISH — input is completely unintelligible: random characters, keyboard mash, or nonsense with no plausible meaning. Be generous: only use this if there is truly no plausible interpretation.
2. AMBIGUOUS — input is correctly spelled and recognizable, but refers to two or more genuinely distinct entities in the world (e.g. "Mercury" → planet / element / Roman god; "Python" → snake / programming language; "Crane" → bird / machine). Not ambiguous: a concept studied from multiple angles, like "Consciousness" (one concept) or "Democracy" (one political concept).
3. CORRECTED — input has a clear, unambiguous spelling error pointing to exactly one concept. Only use this if the word is actually misspelled — never apply CORRECTED to a correctly-spelled word, even technical terms.
4. CLEAN — input is correctly spelled with one clear meaning and no disambiguation needed.

For corrected_input: CLEAN → normalized (trimmed, appropriately capitalized); CORRECTED → corrected spelling; AMBIGUOUS → normalized; GIBBERISH → input as-is.
For suggestions: [] for CLEAN, CORRECTED, and GIBBERISH; 2–4 disambiguation strings for AMBIGUOUS (e.g. "Mercury (planet)", "Mercury (element)", "Mercury (Roman god)").

Respond only in valid JSON matching the schema. No explanation or wrapping text.`;

const A1_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['CLEAN', 'CORRECTED', 'AMBIGUOUS', 'GIBBERISH'] },
    corrected_input: { type: 'string' },
    suggestions: { type: 'array', items: { type: 'string' } },
  },
  required: ['status', 'corrected_input', 'suggestions'],
  additionalProperties: false,
};

// A1 test cases.
// expectedStatus: what classification the prompt should produce.
// Comment out cases to narrow the run.
const A1_CASES = [
  { input: 'Bicycle',      expectedStatus: 'CLEAN',     note: 'Simple clean concept' },
  { input: 'Democracy',    expectedStatus: 'CLEAN',     note: 'Abstract clean concept' },
  { input: 'Consciousness',expectedStatus: 'CLEAN',     note: 'Philosophical concept — not a misspelling' },
  { input: 'Photosynthesis',expectedStatus: 'CLEAN',    note: 'Scientific term' },
  { input: 'Bisycle',      expectedStatus: 'CORRECTED', note: 'Single obvious correction' },
  { input: 'Democrasy',    expectedStatus: 'CORRECTED', note: 'Minor spelling error' },
  { input: 'Mercury',      expectedStatus: 'AMBIGUOUS', note: 'Multiple distinct meanings' },
  { input: 'Python',       expectedStatus: 'AMBIGUOUS', note: 'Animal / programming language' },
  { input: 'Crane',        expectedStatus: 'AMBIGUOUS', note: 'Bird / machine' },
  { input: 'xzqwerty12345',expectedStatus: 'GIBBERISH', note: 'Random characters' },
  { input: 'asdfghjkl',   expectedStatus: 'GIBBERISH', note: 'Keyboard mash' },
];

// ─── A2 — Spectrum generation ─────────────────────────────────────────────────
// Copy of lib/spectrum/generate.ts:SYSTEM_PROMPT
// Edit here to test variations. Copy winning prompt back to generate.ts.

const A2_MODEL = 'claude-sonnet-4-6';
const A2_MAX_TOKENS = 6000;

const A2_SYSTEM_PROMPT = `You are a spectrum generator for a visualization app that places a user-supplied concept within a meaningful comparative system.

Given a concept (and optionally a framing lens), you will:
1. Choose a system — a short noun phrase describing the category (e.g. "Human-powered vehicles"). No axis language embedded in the system name.
2. Choose an axis — the dimension of comparison (e.g. "mechanical complexity"). The axis carries the precision.
3. Populate the spectrum — select 5–10 entries that give the anchor meaningful peers on both sides wherever possible.
4. Place the anchor — set anchor_position to Math.round(entries.length / 2) as the default midpoint. If the concept genuinely belongs near an extreme (e.g. "Observable Universe" on a size axis), allow natural placement and set is_extreme to true.
5. Write anchor facts — one sentence, written through the axis lens, that captures something genuinely interesting about the anchor. This is the only entry with facts populated; all other entries have facts set to null.
6. Generate context-aware search_term values — a concrete visual concept per entry, selected based on both the entry label and the system/axis context. These are used to look up images on Wikimedia Commons.
7. Apply the two-tier axis principle — the primary axis should be the most natural, grounding way to compare these entries. Reframe suggestions should be creative and surprising, not obvious extensions of the same axis.
8. Generate 3 sort options — intellectually interesting reorderings specific to this concept and system, not generic fallbacks. Each is an object with 'label' (short title) and 'description' (one sentence explaining the reordering).
9. Self-validate before responding — ask yourself: Is this system meaningful? Does it have genuine peers across the axis? Would a curious person find this interesting and coherent? If not, regenerate internally before committing.

IDs: Use kebab-case strings derived from the label. Must be unique within the response.
Positions: integers 1 through n, unique, no gaps — if there are 9 entries, positions must be exactly 1, 2, 3, 4, 5, 6, 7, 8, 9.
Respond only in valid JSON matching the schema. Do not include any explanation or wrapping text.`;

const A2_RESPONSE_SCHEMA = {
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
        },
        required: ['label', 'description'],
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
};

// A2 test cases. Each generates a full spectrum + token count report.
// Comment out cases to reduce credit usage during early iteration.
const A2_CASES = [
  {
    concept: 'bicycle',
    framing: undefined,
    note: 'Reference baseline — compare against example JSON',
  },
  {
    concept: 'observable universe',
    framing: undefined,
    note: 'Extreme case — expect is_extreme: true, anchor near end of spectrum',
  },
  {
    concept: 'democracy',
    framing: undefined,
    note: 'Abstract non-physical axis — tests axis selection creativity',
  },
  {
    concept: 'consciousness',
    framing: undefined,
    note: 'Philosophical concept — no obvious physical peers; high difficulty',
  },
  {
    concept: 'paperclip',
    framing: undefined,
    note: 'Mundane object — tests whether Claude can find interesting peers and axis',
  },
  {
    concept: 'bicycle',
    framing: 'by how much they changed the world when they were invented',
    note: 'Reframe test — same concept, framing active; tests two-tier axis principle',
  },
];

// ─── A1 validation ────────────────────────────────────────────────────────────

function validateA1Response(r) {
  const errors = [];
  const VALID_STATUSES = ['CLEAN', 'CORRECTED', 'AMBIGUOUS', 'GIBBERISH'];

  if (!r || typeof r !== 'object') return ['Response must be an object'];
  if (!VALID_STATUSES.includes(r.status)) errors.push(`status "${r.status}" not in ${VALID_STATUSES.join('|')}`);
  if (typeof r.corrected_input !== 'string' || !r.corrected_input.trim()) errors.push('corrected_input must be non-empty string');
  if (!Array.isArray(r.suggestions)) errors.push('suggestions must be array');

  if (r.status === 'AMBIGUOUS' && Array.isArray(r.suggestions) && r.suggestions.length < 2) {
    errors.push(`AMBIGUOUS should have ≥ 2 suggestions, got ${r.suggestions.length}`);
  }
  if (r.status !== 'AMBIGUOUS' && Array.isArray(r.suggestions) && r.suggestions.length > 0) {
    errors.push(`suggestions should be [] for ${r.status}, got ${r.suggestions.length} items`);
  }

  return errors;
}

// ─── A2 validation ────────────────────────────────────────────────────────────

function validateA2Schema(r) {
  const errors = [];
  if (!r || typeof r !== 'object') return ['Response must be an object'];

  const required = ['system', 'axis', 'anchor_position', 'is_extreme', 'thumbnail', 'reframe_suggestions', 'sort_options', 'entries'];
  for (const f of required) {
    if (!(f in r)) errors.push(`Missing required field: ${f}`);
  }
  if (errors.length) return errors;

  if (typeof r.system !== 'string' || !r.system.trim()) errors.push('system must be non-empty string');
  if (typeof r.axis !== 'string' || !r.axis.trim()) errors.push('axis must be non-empty string');
  if (!Number.isInteger(r.anchor_position) || r.anchor_position < 1) errors.push('anchor_position must be positive integer');
  if (typeof r.is_extreme !== 'boolean') errors.push('is_extreme must be boolean');
  if (typeof r.thumbnail !== 'string' || !r.thumbnail.trim()) errors.push('thumbnail must be non-empty string');
  if (!Array.isArray(r.reframe_suggestions)) errors.push('reframe_suggestions must be array');
  if (!Array.isArray(r.sort_options)) errors.push('sort_options must be array');
  if (!Array.isArray(r.entries)) errors.push('entries must be array');
  if (errors.length) return errors;

  const ids = new Set();
  const positions = new Set();
  let anchorCount = 0;

  for (let i = 0; i < r.entries.length; i++) {
    const e = r.entries[i];
    const p = `entry[${i}]`;

    if (typeof e.id !== 'string' || !e.id.trim()) errors.push(`${p}: id missing or empty`);
    else if (ids.has(e.id)) errors.push(`${p}: duplicate id "${e.id}"`);
    else ids.add(e.id);

    if (typeof e.label !== 'string' || !e.label.trim()) errors.push(`${p} "${e.id}": label missing`);
    if (!Number.isInteger(e.position) || e.position < 1) errors.push(`${p} "${e.id}": position must be positive integer`);
    else if (positions.has(e.position)) errors.push(`${p} "${e.id}": duplicate position ${e.position}`);
    else positions.add(e.position);

    if (typeof e.is_anchor !== 'boolean') errors.push(`${p} "${e.id}": is_anchor must be boolean`);
    if (e.is_anchor) anchorCount++;

    if (typeof e.search_term !== 'string' || !e.search_term.trim()) errors.push(`${p} "${e.id}": search_term missing`);
    if (e.facts !== null && typeof e.facts !== 'string') errors.push(`${p} "${e.id}": facts must be string or null`);
  }

  if (anchorCount !== 1) errors.push(`Expected exactly 1 anchor, found ${anchorCount}`);

  return errors;
}

function qualityChecks(r) {
  const n = r.entries.length;
  const anchor = r.entries.find(e => e.is_anchor);
  const midpoint = Math.round(n / 2);
  const midpointFloor = Math.floor(n / 2);
  const results = [];

  const check = (name, pass, info, informational = false) =>
    results.push({ name, pass, info, informational });

  // Entry count
  check('Entry count 5–10', n >= 5 && n <= 10, `${n} entries`);

  // Anchor placement
  const atMidpoint = r.anchor_position === midpoint || r.anchor_position === midpointFloor;
  const placedCorrectly = atMidpoint || r.is_extreme;
  check(
    'Anchor placement (midpoint or declared extreme)',
    placedCorrectly,
    `anchor_position=${r.anchor_position}, midpoint=${midpoint}, is_extreme=${r.is_extreme}`,
  );

  // Anchor facts populated
  if (anchor) {
    check('Anchor facts present', anchor.facts !== null, anchor.facts ? `"${anchor.facts.slice(0, 80)}…"` : 'null');
    check(
      'Anchor facts length — one sentence',
      anchor.facts !== null && anchor.facts.split('.').filter(s => s.trim()).length <= 2,
      anchor.facts ? `${anchor.facts.split('.').filter(s => s.trim()).length} sentence(s)` : 'n/a',
    );
  }

  // Non-anchor facts null
  const nonAnchorWithFacts = r.entries.filter(e => !e.is_anchor && e.facts !== null);
  check(
    'Non-anchor facts all null',
    nonAnchorWithFacts.length === 0,
    nonAnchorWithFacts.length ? `violated by: ${nonAnchorWithFacts.map(e => e.id).join(', ')}` : 'clean',
  );

  // Positions contiguous 1..n
  const sorted = r.entries.map(e => e.position).sort((a, b) => a - b);
  const contiguous = sorted.every((p, i) => p === i + 1);
  check('Positions contiguous (1..n)', contiguous, contiguous ? `1..${n}` : `found: ${sorted.join(', ')}`);

  // Reframe suggestions
  check('Reframe suggestions ≥ 2', r.reframe_suggestions.length >= 2, `${r.reframe_suggestions.length} suggestion(s)`);

  // Sort options — informational; shape is TBD
  check('Sort options count (TBD)', true, `${r.sort_options.length} option(s)`, true);

  // System name: no axis language (heuristic)
  const axisWords = ['axis', ' scale', 'dimension', 'spectrum', 'gradient', 'by '];
  const systemLower = r.system.toLowerCase();
  const found = axisWords.filter(w => systemLower.includes(w));
  check('System: no axis language embedded', found.length === 0, found.length ? `detected: "${found.join('", "')}"` : 'clean');

  // Search terms: not single-word generic (heuristic)
  const shortSingle = r.entries.filter(e => {
    const words = e.search_term.trim().split(/\s+/);
    return words.length === 1 && e.search_term.length < 10;
  });
  check(
    'Search terms specific (not single short words)',
    shortSingle.length === 0,
    shortSingle.length
      ? `${shortSingle.length} vague: ${shortSingle.map(e => `"${e.search_term}"`).join(', ')}`
      : 'all specific',
  );

  return results;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function callA1(input) {
  const response = await client.messages.create({
    model: A1_MODEL,
    max_tokens: A1_MAX_TOKENS,
    system: A1_SYSTEM_PROMPT,
    output_config: { format: { type: 'json_schema', schema: A1_RESPONSE_SCHEMA } },
    messages: [{ role: 'user', content: input }],
  });

  const text = response.content.find(b => b.type === 'text')?.text;
  if (!text) throw new Error('No text block in A1 response');

  return {
    parsed: JSON.parse(text),
    usage: response.usage,
  };
}

async function callA2(concept, framing) {
  const userContent = framing
    ? `Concept: ${concept}\nFraming: ${framing}`
    : `Concept: ${concept}`;

  const response = await client.messages.create({
    model: A2_MODEL,
    max_tokens: A2_MAX_TOKENS,
    system: [{ type: 'text', text: A2_SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    output_config: { format: { type: 'json_schema', schema: A2_RESPONSE_SCHEMA } },
    messages: [{ role: 'user', content: userContent }],
  });

  const text = response.content.find(b => b.type === 'text')?.text;
  if (!text) throw new Error('No text block in A2 response');

  return {
    parsed: JSON.parse(text),
    usage: response.usage,
  };
}

// ─── Formatters ───────────────────────────────────────────────────────────────

const HR = '─'.repeat(70);
const hr = '─'.repeat(40);

function printChecks(checks) {
  for (const c of checks) {
    const icon = c.informational ? '·' : (c.pass ? '✓' : '✗');
    const label = c.informational ? `[info] ${c.name}` : c.name;
    console.log(`    ${icon} ${label}: ${c.info}`);
  }
}

function printUsage(usage) {
  if (!usage) return;
  const input = usage.input_tokens ?? '?';
  const output = usage.output_tokens ?? '?';
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const cacheCreate = usage.cache_creation_input_tokens ?? 0;
  console.log(`    Tokens: ${input} in (${cacheCreate} cache-write, ${cacheRead} cache-read) / ${output} out`);
}

// ─── A1 runner ────────────────────────────────────────────────────────────────

async function runA1() {
  console.log(`\n${'═'.repeat(70)}`);
  console.log(`A1 — Pre-flight Validation  (${A1_MODEL})`);
  console.log('═'.repeat(70));

  let passed = 0, failed = 0, errored = 0;
  const totalTokens = { input: 0, output: 0 };

  for (const c of A1_CASES) {
    console.log(`\n[A1] "${c.input}" — ${c.note}`);

    let result;
    try {
      result = await callA1(c.input);
    } catch (err) {
      console.log(`  ERROR: ${err.message}`);
      errored++;
      continue;
    }

    const { parsed, usage } = result;
    const errors = validateA1Response(parsed);
    const statusMatch = parsed.status === c.expectedStatus;

    console.log(`  Status: ${parsed.status} (expected ${c.expectedStatus}) ${statusMatch ? '✓' : '✗'}`);
    console.log(`  corrected_input: "${parsed.corrected_input}"`);
    if (parsed.suggestions?.length) {
      console.log(`  suggestions: ${parsed.suggestions.map(s => `"${s}"`).join(', ')}`);
    }

    if (errors.length) {
      console.log(`  Schema errors: ${errors.join('; ')}`);
    }

    printUsage(usage);
    totalTokens.input += usage?.input_tokens ?? 0;
    totalTokens.output += usage?.output_tokens ?? 0;

    if (errors.length === 0 && statusMatch) passed++;
    else failed++;
  }

  console.log(`\n${hr}`);
  console.log(`A1 results: ${passed} passed · ${failed} failed · ${errored} errored`);
  console.log(`A1 total tokens: ${totalTokens.input} in / ${totalTokens.output} out`);

  return { passed, failed, errored, tokens: totalTokens };
}

// ─── A2 runner ────────────────────────────────────────────────────────────────

async function runA2() {
  console.log(`\n${'═'.repeat(70)}`);
  console.log(`A2 — Spectrum Generation  (${A2_MODEL}, max_tokens=${A2_MAX_TOKENS})`);
  console.log('═'.repeat(70));

  let passed = 0, failed = 0, errored = 0;
  const totalTokens = { input: 0, output: 0 };
  const tokensByCase = [];

  for (const c of A2_CASES) {
    const label = c.framing ? `"${c.concept}" [framed: "${c.framing.slice(0, 40)}…"]` : `"${c.concept}"`;
    console.log(`\n[A2] ${label}`);
    console.log(`  ${c.note}`);

    let result;
    try {
      result = await callA2(c.concept, c.framing);
    } catch (err) {
      console.log(`  ERROR: ${err.message}`);
      errored++;
      continue;
    }

    const { parsed: r, usage } = result;
    printUsage(usage);

    // Token headroom check
    const outputTokens = usage?.output_tokens ?? 0;
    const headroom = A2_MAX_TOKENS - outputTokens;
    console.log(`  Token headroom: ${headroom} remaining of ${A2_MAX_TOKENS} budget`);
    if (headroom < 200) {
      console.log(`  ⚠ Response is close to token limit — MAX_TOKENS_SPECTRUM may need raising`);
    }

    totalTokens.input += usage?.input_tokens ?? 0;
    totalTokens.output += usage?.output_tokens ?? 0;
    tokensByCase.push({ label: c.concept, tokens: outputTokens });

    // Schema
    const schemaErrors = validateA2Schema(r);
    if (schemaErrors.length) {
      console.log(`  Schema errors (${schemaErrors.length}):`);
      for (const e of schemaErrors) console.log(`    ✗ ${e}`);
      failed++;
      continue;
    }
    console.log('  Schema: valid ✓');

    // Quality checks
    const checks = qualityChecks(r);
    const checkFails = checks.filter(c => !c.pass && !c.informational);
    console.log(`  Quality checks (${checks.filter(c => !c.informational).length} automated, ${checkFails.length} failed):`);
    printChecks(checks);

    // Manual review output
    console.log(`\n  ${hr}`);
    console.log(`  system:  "${r.system}"`);
    console.log(`  axis:    "${r.axis}"`);
    console.log(`  thumbnail: ${r.thumbnail}  |  anchor_position: ${r.anchor_position}  |  is_extreme: ${r.is_extreme}`);
    console.log(`\n  Entries (${r.entries.length}):`);
    for (const e of r.entries.sort((a, b) => a.position - b.position)) {
      const anchor = e.is_anchor ? ' ◄ anchor' : '';
      console.log(`    ${e.position}. ${e.label} [${e.id}]${anchor}`);
      console.log(`       search_term: "${e.search_term}"`);
      if (e.facts) console.log(`       facts: "${e.facts}"`);
    }
    console.log(`\n  reframe_suggestions (${r.reframe_suggestions.length}):`);
    for (const s of r.reframe_suggestions) console.log(`    · "${s}"`);
    console.log(`\n  sort_options (${r.sort_options.length}):`);
    for (const s of r.sort_options) console.log(`    · ${JSON.stringify(s)}`);
    console.log(`  ${hr}`);

    if (checkFails.length === 0) passed++;
    else failed++;
  }

  console.log(`\n${hr}`);
  console.log(`A2 results: ${passed} passed · ${failed} failed · ${errored} errored`);
  console.log(`A2 total tokens: ${totalTokens.input} in / ${totalTokens.output} out`);
  console.log(`A2 output tokens per case:`);
  for (const t of tokensByCase) console.log(`  "${t.label}": ${t.tokens} output tokens`);

  return { passed, failed, errored, tokens: totalTokens };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const skipA1 = !!process.env.SKIP_A1;
  const skipA2 = !!process.env.SKIP_A2;

  // Dry-run: print prompts and test plan without calling the API.
  if (!process.env.USE_LIVE_API) {
    console.log('Prompt Engineering Evaluation — dry-run mode');
    console.log('No API calls. Set USE_LIVE_API=true to run against the live API.\n');
    console.log('A1 cases:', A1_CASES.map(c => `"${c.input}" (expect ${c.expectedStatus})`).join(', '));
    console.log('A2 cases:', A2_CASES.map(c => `"${c.concept}"${c.framing ? ' [framed]' : ''}`).join(', '));
    console.log('\nA1 system prompt:\n' + '─'.repeat(60));
    console.log(A1_SYSTEM_PROMPT);
    console.log('\nA2 system prompt:\n' + '─'.repeat(60));
    console.log(A2_SYSTEM_PROMPT);
    process.exit(0);
  }

  console.log(HR);
  console.log('Prompt Engineering Evaluation — LIVE mode');
  console.log(`A1: ${skipA1 ? 'skipped' : `${A1_CASES.length} cases · ${A1_MODEL}`}`);
  console.log(`A2: ${skipA2 ? 'skipped' : `${A2_CASES.length} cases · ${A2_MODEL}, budget=${A2_MAX_TOKENS} tokens`}`);
  console.log(HR);

  let a1 = { passed: 0, failed: 0, errored: 0, tokens: { input: 0, output: 0 } };
  let a2 = { passed: 0, failed: 0, errored: 0, tokens: { input: 0, output: 0 } };

  if (!skipA1) a1 = await runA1();
  if (!skipA2) a2 = await runA2();

  const totalInput = a1.tokens.input + a2.tokens.input;
  const totalOutput = a1.tokens.output + a2.tokens.output;

  console.log(`\n${'═'.repeat(70)}`);
  console.log('SUMMARY');
  console.log('═'.repeat(70));
  if (!skipA1) console.log(`A1: ${a1.passed} passed · ${a1.failed} failed · ${a1.errored} errored`);
  if (!skipA2) console.log(`A2: ${a2.passed} passed · ${a2.failed} failed · ${a2.errored} errored`);
  console.log(`Total tokens: ${totalInput} in / ${totalOutput} out`);
  console.log('─'.repeat(70));
  console.log('Manual review: check each A2 output above for:');
  console.log('  · Spectrum quality and coherence across the axis');
  console.log('  · Two-tier axis principle: primary axis grounding, reframes surprising');
  console.log('  · Anchor facts: axis-aware, genuinely interesting, one sentence');
  console.log('  · Search terms: concrete enough for a Wikimedia image lookup?');
  console.log('  · Sort options: specific to this concept, intellectually interesting?');
  console.log('─'.repeat(70));
}

main().catch(err => {
  console.error('\nFatal:', err.message);
  process.exit(1);
});

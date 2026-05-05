/**
 * S5 — Server-side Cache
 *
 * Evaluation script for the S5 spike. Demonstrates cache.get / cache.set adapter
 * semantics using a Map-based simulation layer — no Next.js runtime required.
 *
 * At Step 11 integration, the Map is replaced by the `use cache` directive on
 * the A2 route handler. The normalizeKey function and adapter interface remain
 * the stable swap boundary.
 *
 * Usage:
 *   node artifacts/s5-server-cache/spike.js
 */

import * as readline from 'node:readline/promises';

// ─── Cache adapter ─────────────────────────────────────────────────────────────
// Map-based simulation of Next.js `use cache` deduplication behavior.
// Swap target at Step 11: `use cache` directive on A2 route handler.
// Swap target post-MVP: Redis / Upstash via the same get/set interface.

class SpectrumCache {
  #store = new Map();

  get(key) {
    return this.#store.get(key) ?? null;
  }

  set(key, value) {
    this.#store.set(key, value);
  }

  clear() {
    this.#store.clear();
  }

  get size() {
    return this.#store.size;
  }
}

function normalizeKey(concept, framing) {
  const c = concept.trim().toLowerCase();
  const f = framing ? framing.trim().toLowerCase() : '';
  return f ? `${c}:${f}` : c;
}

const cache = new SpectrumCache();

// ─── Mock handler (A2 simulation layer) ───────────────────────────────────────
// Wraps A2 mock responses with an invocation counter.
// Handler call count is the observable that proves cache hit behavior.

let handlerInvocations = 0;

const MOCK_RESPONSES = {
  'bicycle':              { system: 'Human-powered vehicles',               axis: 'mechanical complexity',  entries: 7 },
  'observable universe':  { system: 'Cosmic structures',                    axis: 'physical size',           entries: 8 },
  'democracy':            { system: 'Systems of collective decision-making', axis: 'participation demanded',  entries: 9 },
};

function mockGenerateSpectrum(concept, framing) {
  handlerInvocations++;
  const key = concept.trim().toLowerCase();
  const base = MOCK_RESPONSES[key];
  if (!base) return { _unsupported: true, concept };
  return { ...base, concept, framing: framing ?? null };
}

// ─── Cached spectrum function ──────────────────────────────────────────────────

function getCachedSpectrum(concept, framing) {
  const key = normalizeKey(concept, framing);
  const cached = cache.get(key);
  if (cached !== null) {
    return { result: cached, cacheHit: true, key };
  }
  const result = mockGenerateSpectrum(concept, framing);
  cache.set(key, result);
  return { result, cacheHit: false, key };
}

// ─── Test runner ──────────────────────────────────────────────────────────────

function check(conditions) {
  let allPassed = true;
  for (const [pass, msg] of conditions) {
    console.log(`    ${pass ? '✓' : '✗'} ${msg}`);
    if (!pass) allPassed = false;
  }
  return allPassed;
}

async function run() {
  console.log('S5: Server-side Cache — Spike Evaluation');
  console.log('Mode: SIMULATION (Map-based cache · no Next.js runtime)');
  console.log('─'.repeat(60));

  let passed = 0;
  let failed = 0;

  // ── Test 1: Cache hit on repeated call ─────────────────────────────────────
  {
    cache.clear(); handlerInvocations = 0;
    console.log('\n[1] Cache hit — same concept, repeated call');

    const first  = getCachedSpectrum('Bicycle');
    const invAfterFirst  = handlerInvocations;
    const second = getCachedSpectrum('Bicycle');
    const invAfterSecond = handlerInvocations;

    console.log(`  Call 1: key="${first.key}"  cacheHit=${first.cacheHit}  invocations after=${invAfterFirst}`);
    console.log(`  Call 2: key="${second.key}"  cacheHit=${second.cacheHit}  invocations after=${invAfterSecond}`);
    console.log('  Checks:');

    const ok = check([
      [!first.cacheHit,
        'Call 1 is a cache miss (handler invoked)'],
      [first.result.system === 'Human-powered vehicles',
        'Call 1 returns correct mock response'],
      [second.cacheHit,
        'Call 2 is a cache hit (handler not re-invoked)'],
      [invAfterFirst === 1,
        `Handler invoked exactly once after call 1 (got ${invAfterFirst})`],
      [invAfterSecond === 1,
        `Handler not re-invoked on cache hit (still ${invAfterSecond})`],
      [first.result === second.result,
        'Cached result is the same object reference'],
    ]);
    if (ok) passed++; else failed++;
  }

  // ── Test 2: Distinct concepts — independent cache entries ──────────────────
  {
    cache.clear(); handlerInvocations = 0;
    console.log('\n[2] Distinct concepts — independent cache entries');

    const calls = [
      getCachedSpectrum('Bicycle'),
      getCachedSpectrum('Democracy'),
      getCachedSpectrum('Observable Universe'),
    ];
    const invAfter = handlerInvocations;

    for (const { key, cacheHit } of calls) {
      console.log(`  key="${key}"  cacheHit=${cacheHit}`);
    }
    console.log(`  Total invocations: ${invAfter}  Cache size: ${cache.size}`);
    console.log('  Checks:');

    const ok = check([
      [calls.every(c => !c.cacheHit),
        'All three calls are cache misses'],
      [invAfter === 3,
        `Handler invoked once per concept (got ${invAfter})`],
      [cache.size === 3,
        `Cache has 3 distinct entries (got ${cache.size})`],
      [new Set(calls.map(c => c.key)).size === 3,
        'All three keys are distinct'],
    ]);
    if (ok) passed++; else failed++;
  }

  // ── Test 3: Key normalization — case and whitespace variants ───────────────
  {
    cache.clear(); handlerInvocations = 0;
    console.log('\n[3] Key normalization — case and whitespace variants');

    const variants = [
      getCachedSpectrum('Bicycle'),
      getCachedSpectrum('bicycle'),
      getCachedSpectrum('BICYCLE'),
      getCachedSpectrum(' Bicycle '),
    ];
    const invAfter = handlerInvocations;

    for (const [i, { key, cacheHit }] of variants.entries()) {
      const label = ['Bicycle', 'bicycle', 'BICYCLE', ' Bicycle '][i];
      console.log(`  "${label}" → key="${key}"  cacheHit=${cacheHit}`);
    }
    console.log(`  Total invocations: ${invAfter}  Cache size: ${cache.size}`);
    console.log('  Checks:');

    const ok = check([
      [variants.every(v => v.key === 'bicycle'),
        'All four variants normalize to "bicycle"'],
      [!variants[0].cacheHit,
        'First call ("Bicycle") is a cache miss'],
      [variants.slice(1).every(v => v.cacheHit),
        'Variants 2–4 are all cache hits'],
      [invAfter === 1,
        `Handler invoked exactly once for all four variants (got ${invAfter})`],
      [cache.size === 1,
        `Cache has 1 entry (got ${cache.size})`],
    ]);
    if (ok) passed++; else failed++;
  }

  // ── Test 4: Absent vs. empty-string framing → same key ────────────────────
  {
    cache.clear(); handlerInvocations = 0;
    console.log('\n[4] Framing edge — absent vs. empty string');

    const noFraming    = getCachedSpectrum('Bicycle');
    const emptyFraming = getCachedSpectrum('Bicycle', '');
    const invAfter = handlerInvocations;

    console.log(`  No framing:    key="${noFraming.key}"  cacheHit=${noFraming.cacheHit}`);
    console.log(`  Empty framing: key="${emptyFraming.key}"  cacheHit=${emptyFraming.cacheHit}`);
    console.log(`  Total invocations: ${invAfter}`);
    console.log('  Checks:');

    const ok = check([
      [noFraming.key === emptyFraming.key,
        `Both produce the same key ("${noFraming.key}")`],
      [!noFraming.cacheHit,
        'No-framing call is a cache miss'],
      [emptyFraming.cacheHit,
        'Empty-framing call is a cache hit'],
      [invAfter === 1,
        `Handler invoked once for both (got ${invAfter})`],
    ]);
    if (ok) passed++; else failed++;
  }

  // ── Test 5: Same concept, distinct framings → distinct entries ─────────────
  {
    cache.clear(); handlerInvocations = 0;
    console.log('\n[5] Framing scope — same concept, distinct framings');

    const noFraming   = getCachedSpectrum('Bicycle');
    const sizeFraming = getCachedSpectrum('Bicycle', 'by size');
    const invAfter = handlerInvocations;

    console.log(`  No framing:  key="${noFraming.key}"         cacheHit=${noFraming.cacheHit}`);
    console.log(`  "by size":   key="${sizeFraming.key}"  cacheHit=${sizeFraming.cacheHit}`);
    console.log(`  Total invocations: ${invAfter}  Cache size: ${cache.size}`);
    console.log('  Checks:');

    const ok = check([
      [noFraming.key !== sizeFraming.key,
        'Distinct framings produce distinct keys'],
      [noFraming.key === 'bicycle',
        `No-framing key is "bicycle" (got "${noFraming.key}")`],
      [sizeFraming.key === 'bicycle:by size',
        `"by size" key is "bicycle:by size" (got "${sizeFraming.key}")`],
      [!noFraming.cacheHit && !sizeFraming.cacheHit,
        'Both calls are cache misses (independent entries)'],
      [invAfter === 2,
        `Handler invoked once per distinct framing (got ${invAfter})`],
      [cache.size === 2,
        `Cache has 2 entries (got ${cache.size})`],
    ]);
    if (ok) passed++; else failed++;
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(60));
  console.log(`${passed} test groups passed  ·  ${failed} failed`);

  console.log(`
Exit condition (confirm manually):
  All five test groups pass with all checks green. Specifically:
    1. Repeated call → cache hit, handler invoked once only
    2. Distinct concepts → independent entries, each invokes handler once
    3. Case/whitespace variants → same cache entry, handler invoked once
    4. Absent and empty-string framing → same key
    5. Same concept, distinct framings → distinct entries`);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('\nDo all five groups pass? (y/n): ');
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

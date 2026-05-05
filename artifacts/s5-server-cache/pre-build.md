# Pre-Build Declaration — S5: Server-side Cache

> Updated from prior deferred record. Original scope assumed in-memory LRU — corrected to Next.js `use cache` in a prior session. A2 is now spike complete; spike is now executing as a Node.js evaluation script.

---

## Spike

**Goal:** Verify that the `cache.get` / `cache.set` adapter interface correctly deduplicates repeated requests for the same concept+framing pair, and that `normalizeKey` collapses case/whitespace variants to a single cache entry.

**Hardcoded input:** Mock `generateSpectrum` handler wrapping A2 mock responses (Bicycle, Observable Universe, Democracy) with an invocation counter. No live API calls — cache semantics are the evaluation target, not response content.

**Artifact format:** Node.js evaluation script (no browser artifact). `use cache` requires the Next.js runtime — this spike demonstrates interface semantics via a Map-based simulation layer. Actual `use cache` integration is deferred to Step 11 alongside the Next.js app scaffold.

**Exit condition:** Running `node artifacts/s5-server-cache/spike.js` confirms all five test groups green:
1. Repeated call for same concept returns cached response — handler invoked exactly once
2. Distinct concepts each invoke the handler independently, producing separate cache entries
3. Case/whitespace variants (`"Bicycle"`, `"bicycle"`, `"BICYCLE"`, `" Bicycle "`) all collapse to the same cache entry — handler invoked once for all four
4. Absent framing and empty-string framing produce the same cache key
5. Same concept with distinct framings produces distinct cache entries, each invoking the handler once

---

## Dependencies

- [x] S1 — constants and schema — `spike complete`
- [x] A2 — Call 2 Spectrum Generation — `spike complete` (mock responses are the hardcoded input)

---

## Scope

### In scope

- `SpectrumCache` class: `get(key)`, `set(key, value)`, `clear()` backed by a Map
- `normalizeKey(concept, framing?)` — lowercase + trim; absent/empty framing collapses to concept-only key
- `getCachedSpectrum(concept, framing?)` — checks cache before invoking mock handler; stores miss results
- Five test groups covering: hit/miss semantics, independent entries, normalization, framing edge cases

### Out of scope

| Excluded | Reason |
|---|---|
| `use cache` directive | Next.js runtime required; not available in Node.js evaluation script |
| Redis / Upstash | Swap-target behind adapter; not spike scope |
| `CACHE_MAX_SIZE` eviction | Redis/Upstash-tier concern; Map has no cap by design |
| Cache invalidation | Not in scope for MVP |
| Browser artifact | `use cache` requires Next.js server environment |

---

## Key implementation calls

- **Map as simulation layer** — faithfully models `use cache` semantics (get/set; miss invokes handler) without the Next.js runtime; adapter interface is identical to what wraps `use cache` at integration
- **`normalizeKey` treats absent and empty-string framing identically** — `""` after trim is treated as no framing; key is concept-only; prevents equivalent inputs from producing separate cache entries
- **Each test group resets state** — `handlerInvocations` counter and cache cleared before each group for a clean slate

---

## Provisional adapter contract

**Consumes:** `{ concept: string, framing?: string }` from A1 resolution output (validated concept + optional framing)

**Exposes:**
- `normalizeKey(concept: string, framing?: string): string`
- `cache.get(key: string): SpectrumResponse | null`
- `cache.set(key: string, value: SpectrumResponse): void`
- `getCachedSpectrum(concept: string, framing?: string): SpectrumResponse`

Cache key structure: `concept.trim().toLowerCase()` when no framing; `concept.trim().toLowerCase() + ':' + framing.trim().toLowerCase()` when framing is present and non-empty.

---

## Open questions and risks

- **`use cache` cross-instance behavior on Vercel** — Next.js Data Cache behavior across serverless function instances needs verification at Step 11 integration; this spike confirms the interface contract only; the platform-level guarantee is a Step 11 concern

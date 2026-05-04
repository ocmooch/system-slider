# Pre-Build Declaration — S5: Server-side Cache

> Revised after clarification session. Original scope assumed in-memory LRU; baseline corrected to Next.js `use cache` per `docs/architecture.md`. Spike deferred — not building at this time. Declaration filed as record.

---

## Spike

**Goal:** Verify that the `use cache` directive on the Call 2 route handler correctly deduplicates repeated requests for the same concept+framing pair without re-invoking the Anthropic API.

**Hardcoded input:** Mocked Call 2 handler returning one of three example JSON responses (Bicycle, Observable Universe, Democracy), selected by concept string. `use cache` applied to the handler function. Two identical calls fired sequentially — first should invoke the handler; second should return from cache.

**Exit condition:** Second call for identical concept+framing returns the cached response and logs no second invocation of the mock handler (handler ran once only, confirmed in server logs or observability panel).

---

## Dependencies

- A2 (Call 2 API route) — `not started`. `use cache` lives on the A2 handler function; the spike cannot be meaningfully isolated from A2.
- Next.js app scaffolding — not yet built. A browser-only artifact cannot simulate `use cache` behavior.

Per roadmap, S5 builds **alongside A2 at Step 11** — not independently.

---

## Scope

### In scope

- `use cache` directive on the Call 2 route handler
- Cache key derivation from concept + framing arguments (normalized: lowercase + trim)
- Hit/miss observable via handler invocation count
- Adapter interface: `cache.get(key)` / `cache.set(key, value)` wrapping `use cache` behavior

### Out of scope

| Excluded | Reason |
|---|---|
| In-memory LRU module | Not valid on Vercel serverless; `use cache` is the correct baseline |
| `CACHE_MAX_SIZE` cap (baseline) | Redis/Upstash-tier concern only; `use cache` eviction is platform-managed |
| LRU eviction policy | Redis/Upstash tier; not a baseline implementation decision |
| Redis / Upstash | Swap target behind adapter; not spike scope |
| Browser-only artifact | `use cache` requires Next.js server environment; cannot be simulated client-side |

---

## Key implementation calls

- **`use cache` as baseline, not custom in-memory module** — in-memory process-local cache is not valid on Vercel serverless; Next.js 15 Data Cache is the correct baseline
- **`CACHE_MAX_SIZE` is Redis/Upstash-tier concern** — constant remains in the codebase for the swap tier; not applicable to `use cache` baseline
- **Adapter surface unchanged** — `architecture.md` adapter table already specified `cache.get` / `cache.set` as the interface; internal implementation is `use cache`; adapter is the stable boundary

---

## Provisional adapter contract

**Consumes:** `{ concept: string, framing: string }` from Call 1 resolution; normalized to cache key internally

**Exposes:**
- `cache.get(key: string): CachedSpectrum | null`
- `cache.set(key: string, value: CachedSpectrum): void`
- Cache key structure: `normalize(concept) + ":" + normalize(framing)`

---

## Open questions and risks

- **`use cache` key generation** — Next.js derives cache keys from function arguments automatically; confirm the key includes the full concept+framing pair and not just a subset
- **Cross-instance cache sharing on Vercel** — Next.js Data Cache behavior across serverless function instances needs verification at A2 integration time
- **`CACHE_MAX_SIZE` relevance at baseline** — may become irrelevant if `use cache` handles eviction natively; revisit when A2 is built and Redis/Upstash tier is scoped

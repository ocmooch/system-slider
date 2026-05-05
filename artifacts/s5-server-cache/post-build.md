# Post-Build Summary — S5: Server-side Cache

---

## What was built

A Map-based simulation of the `use cache` adapter interface confirming that `normalizeKey` and `getCachedSpectrum` correctly deduplicate requests and collapse case/whitespace/framing-absence variants to a single cache entry. All five test groups passed on first run with no surprises.

---

## Exit condition

**Met**

---

## Implementation calls made

| Decision | Value or choice | Rationale |
|---|---|---|
| Interactive confirmation prompt | `readline` question at script end; non-zero exit on "n" | Makes exit condition evaluation explicit and auditable — "y" confirms the run was observed and verified, not just executed |
| `size` getter on `SpectrumCache` | Exposes `Map.size` | Enables per-group test assertions verifying expected cache entry count; not part of the adapter interface |

---

## Divergences from declaration

None — spike proceeded as declared.

---

## Adapter contract

**Status: Provisional**

**Consumes:** `{ concept: string, framing?: string }` from A1 resolution output (validated concept + optional framing)

**Exposes:**
- `normalizeKey(concept: string, framing?: string): string`
- `cache.get(key: string): SpectrumResponse | null`
- `cache.set(key: string, value: SpectrumResponse): void`
- `getCachedSpectrum(concept: string, framing?: string): SpectrumResponse`

Cache key structure: `concept.trim().toLowerCase()` when no framing; `concept.trim().toLowerCase() + ':' + framing.trim().toLowerCase()` when framing is present and non-empty.

Contract is provisional: `use cache` integration requires the Next.js runtime at Step 11. The Map simulation confirms the interface contract; platform-level deduplication behavior across Vercel serverless instances is a Step 11 concern.

---

## What this exposes to adjacent components

`getCachedSpectrum` wraps the A2 route handler at Step 11 — the Map is replaced by the `use cache` directive on `generateSpectrum`. The `normalizeKey` function and the `cache.get` / `cache.set` interface are the stable swap boundary. Any A2 path that calls `generateSpectrum` directly rather than through `getCachedSpectrum` bypasses the cache entirely.

---

## ADR-worthy decisions

None.

---

## Suggested next step

Proceed to A3 (Call 3: Facts on Demand), or proceed to Step 11 (Next.js app scaffold) where A2 and S5 converge and the `use cache` directive replaces the Map simulation.

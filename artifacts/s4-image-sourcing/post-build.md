# Post-Build Summary — S4: Image Sourcing

> Completed after browser evaluation.

---

## What was built

`fetchEntryImage(searchTerm)` queries Wikimedia Commons (`generator=search`, File namespace, 20 candidates) and returns the first usable jpg/png/webp result sorted by search-result index. All six test terms resolved correctly — concrete, proper-noun, and abstract/scientific terms returned usable URLs; the low-hit term (`technocracy expert panel governance`) returned null as expected. sessionStorage caching confirmed working: repeated page loads show `(cached)` labels and fire no network requests.

---

## Exit condition

**Met**

---

## Implementation calls made

| Decision | Value or choice | Rationale |
|---|---|---|
| Sort candidates by `page.index` | Ascending index order | Wikimedia object key order is arbitrary; search-result index preserves relevance ranking so first hit wins correctly |
| Strip query strings before extension check | `url.split('?')[0]` before regex | API URLs often include `?width=…` suffixes that caused `.jpg?width=480` to fail the extension regex |
| Prefer `thumburl` over source `url` for display | 480px-wide scaled version | Avoids loading multi-MB originals; thumburl always present when `iiurlwidth` is set |
| Cache null results with `__null__` sentinel | `sessionStorage.setItem(key, '__null__')` | Distinguishes "known miss" from "not yet fetched"; prevents redundant re-fetches for known-bad terms |
| Do not cache network errors | Return `{ url: null, fromCache: false }` without writing | Transient failures shouldn't poison the cache; only resolved results (including null) are persisted |
| Test terms use descriptive multi-word phrases | e.g., `"classic bicycle side view"` not `"bicycle"` | Matches expected Call 2 `search_term` output style; validates that prompt engineering for search_term quality is load-bearing for hit rate |

---

## Divergences from declaration

None — spike proceeded as declared. sessionStorage caching was added as part of the spike iteration and was within declared scope.

---

## Adapter contract

**Status: Provisional**

**Consumes:** `search_term: string` — from S1 schema, passed in by whichever component triggers image loading (U3 entry rendering, via S3 request queue)

**Exposes:** `fetchEntryImage(searchTerm: string): Promise<{ url: string | null, fromCache: boolean }>`

Fallback to emoji or styled label on `url: null` is a rendering concern — adapter responsibility ends at returning null.

---

## What this exposes to adjacent components

U3 (entry rendering) calls `fetchEntryImage` with the entry's `search_term`. It receives `url` (display-ready, 480px-wide) or `null`. On null, U3 renders the emoji/label fallback — no fallback logic lives in the adapter. S3 (request queue) manages when `fetchEntryImage` is called; the adapter is stateless and idempotent beyond sessionStorage.

---

## ADR-worthy decisions

None.

---

## Suggested next step

S4 spike is complete. Per roadmap, next is S5 (server-side cache) or the first build phase — check `docs/roadmap.md` for current position.

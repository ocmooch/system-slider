# Post-Build Summary — A3: Call 3 — Facts on Demand

> Complete this summary after the artifact has been evaluated — not after generation. Evaluation means the exit condition has been tested in the browser.

---

## What was built

`generateFacts(entries, system, axis, framing?)` sends a single batch prompt to Claude Haiku and returns `{ results: Array<{ id: string, facts: string }> }`. All four declared test cases passed (full batch, single-entry, framing-active, malformed-response rejection), plus both boundary checks (empty batch short-circuit and over-limit rejection before any Claude call).

---

## Exit condition

**Met**

---

## Implementation calls made

| Decision | Value or choice | Rationale |
|---|---|---|
| Mock key format | `comma-joined IDs + ':framed' suffix` | Deterministic and human-readable; unrecognized combos return `_unsupported` sentinel rather than throwing — output stays informative during test expansion |
| `validateShape()` is count-blind | No check that `results.length === entries.length` | `output_config.format` can enforce structure but not count equality; count is verified by the test runner assertions (not the runtime validator); caller (S3) is responsible for detecting missing entries |
| `_unsupported` sentinel in mock fallback | Returns `{ _unsupported: true, reason: "..." }` | Lets the test runner report a helpful message rather than a throw — the test runner handles it as a `failed` case without crashing the suite |
| `validateShape()` not called on mock path | Mock responses bypass shape validation | Mocks are authored and assumed valid; validation defends against Claude returning unexpected structure, not authored constants |

---

## Divergences from declaration

None — spike proceeded as declared.

---

## Adapter contract

**Status: Provisional**

**Consumes:** `{ entries: Array<{ id: string, label: string, position: number }>, system: string, axis: string, framing?: string }`

**Exposes:** `generateFacts(entries, system, axis, framing?): Promise<{ results: Array<{ id: string, facts: string }> }>` — and at integration: `POST /api/facts`

---

## What this exposes to adjacent components

S3 calls `generateFacts()` with a batch of `{ id, label, position }` entries plus `system` and `axis` from the spectrum response, and optionally `framing` from `framingHistory.active.framingString` in S2 state. S3 is responsible for cache-checking before enqueue and for detecting missing entries in the response (if Claude returns fewer results than input). A3 enforces batch size at the function boundary — S3 must never send more than `FACTS_BATCH_SIZE` entries per call.

---

## ADR-worthy decisions

None.

---

## Suggested next step

Proceed to Step 13: wire `POST /api/facts` as a Next.js route, integrating `generateFacts()` with the S3 request queue and replacing the mock simulation layer with live Claude calls. Step 12 (prompt engineering iteration) precedes this — complete Step 12 before wiring A3 + S3.

# Pre-Build Declaration — A3: Call 3 — Facts on Demand

## Spike

**Goal:** Evaluate the API route and prompt design for generating one-sentence, framing-aware facts for a batch of entries in a single Claude call.

**Hardcoded input:** Entry arrays drawn from the Bicycle mock response in `artifacts/a2-call-2/spike.js` — all three entries (`kick-scooter`, `skateboard`, `unicycle`) with `system: "Human-powered vehicles"`, `axis: "mechanical complexity"`. Framing cases use the reframe suggestion `"by how much they changed the world when they were invented"`.

**Exit condition:** Running `node artifacts/a3-call-3/spike.js` completes all four test cases. Each case produces a response that (a) parses against `{ results: Array<{ id: string, facts: string }> }` without error, (b) contains the correct number of results, and (c) each result has a non-empty string `facts`. The malformed-response case confirms the validator rejects and does not pass through bad data. All four cases exit green.

---

## Dependencies

- [x] A2 Call 2 — `built` — provides mock entries and framing strings used as hardcoded input
- [x] S3 Request Queue — `spike complete` — confirms batch size, two-tier queue shape, and that cache checking is S3's responsibility (not A3's)

---

## Scope

### In scope

- `generateFacts(entries, system, axis, framing?)` function: sends a single batch prompt to Claude, returns `{ results: Array<{ id, facts }> }`
- JSON output schema enforcement via `output_config.format` (same pattern as A1/A2)
- Manual shape validator (Zod replaces at integration)
- Max batch size enforcement at the route boundary before any Claude call
- Mock simulation layer (default); live API path gated behind `USE_LIVE_API=true`
- Prompt caching marker on system prompt

### Out of scope

| Excluded | Reason |
|---|---|
| Cache check / deduplication | S3's responsibility — A3 generates for whatever it receives |
| Next.js `app/api/facts/route.ts` | Route wiring is integration work (Step 12+), not spike scope |
| Retry logic | Transient error handling is S3's responsibility per S3 session notes |
| Facts quality assessment | Prompt engineering workstream — post-MDS |
| Framing ID generation | `crypto.randomUUID()` lives in S2; A3 receives the resolved framing string |

---

## Key implementation calls

- **Model: `claude-haiku-4-5`** — one sentence per entry, high-frequency call, no complex reasoning; Haiku is faster and cheaper than Sonnet for this use case (same choice as A1)
- **Single batch call:** All entries sent in one Claude invocation; Claude returns a `results` array keyed by `id`. One call per batch, not one call per entry — fewer round trips, simpler state management.
- **Framing goes in user turn only:** `framing` is user-supplied text; per `api.md` security rules, it is never interpolated into the system prompt. The user turn carries: entry list, system, axis, and optional framing.
- **Max batch size enforced at boundary:** Input arrays longer than `FACTS_BATCH_SIZE` (3) are rejected before any Claude call — same pattern as A1's length guard.
- **Empty batch short-circuits:** 0-length input returns `{ results: [] }` immediately, no Claude call.
- **Response ID alignment:** Claude must return one result per input entry; validator checks that every returned `id` appears in the input set.

---

## Feel values

*Not feel-dependent. No tunable constants whose correct value can only be judged by running it.*

---

## Boundary conditions to test

| Condition | How to test |
|---|---|
| Full batch (3 entries) | Standard case — `FACTS_BATCH_SIZE` entries, no framing |
| Single-entry batch | 1 entry — simulates priority queue's first-fire path |
| Framing active | 3 entries + framing string — confirms framing influence in prompt shape |
| Empty batch | 0 entries — confirm short-circuit, `results: []`, no Claude call |
| Over-limit batch | 4+ entries — confirm route-level rejection before Claude call |
| Malformed response | Hardcoded bad JSON fed through validator — confirm rejection |

---

## Provisional adapter contract

**Consumes:** `{ entries: Array<{ id: string, label: string, position: number }>, system: string, axis: string, framing?: string }`

**Exposes:** `generateFacts(entries, system, axis, framing?): Promise<{ results: Array<{ id: string, facts: string }> }>` — and at integration: `POST /api/facts`

---

## Open questions and risks

- **Prompt structure for batch facts:** The system prompt sets the axis/system context; the user turn lists entries + optional framing. The risk is Claude returning results in a different order than input, or omitting an entry ID. The validator must catch both. The `output_config.format` JSON schema can partially enforce structure but cannot guarantee ID alignment — the shape validator handles that check.
- **One-sentence discipline:** Claude may produce multi-sentence facts if not explicitly constrained. System prompt must be explicit: exactly one sentence per entry.

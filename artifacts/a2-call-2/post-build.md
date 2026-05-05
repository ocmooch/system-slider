# Post-Build Summary — A2: Call 2 Spectrum Generation

## What was built

A Node.js evaluation script (`spike.js`) that tests `generateSpectrum()` against three concept inputs using a mock simulation layer identical in structure to A1's. All five exit conditions passed in mock mode. The live API path is implemented, prompt-cached, and gated behind `USE_LIVE_API=true`. A manual shape validator enforces the response schema at ingestion — Zod is the production replacement but not installed in the project yet.

## Exit condition

**Met.** 3/3 cases, 21/21 checks. Manual confirmation received.

## Implementation calls made

| Decision | Value or choice | Rationale |
|---|---|---|
| No Zod in spike — manual shape validator | `validateShape()` function | Zod not in project; manual checks mirror what Zod will enforce at integration; keeps spike self-contained without adding a mid-spike dependency |
| Two-schema separation for integration | `CallTwoResponseSchema` (strict) vs. `Entry` state type (loose) | Point 4's `facts: null` invariant is a Call 2 response contract, not a persistent app-state invariant; Call 3 writes into state after ingestion, never back through the validator |
| `sort_options` as opaque array in schema and `[]` in mocks | `{ type: 'array' }` / `[]` | SortOption shape TBD post-MDS; structurally present without committing to a shape |
| `MAX_TOKENS_SPECTRUM` set to 6000 | 6000 | Upper-bound estimate from architecture doc; actual profiling is Step 12 |

## Divergences from declaration

| Divergence | Reason |
|---|---|
| Zod excluded from spike | Not installed in project; manual validator used with explicit handoff note for integration |

## Adapter contract

**Status: Provisional**

**Consumes:** `{ concept: string, framing?: string }` — validated concept from A1 output; framing optional (default framing used when absent)

**Exposes:** `generateSpectrum(concept: string, framing?: string): Promise<SpectrumResponse>`

where `SpectrumResponse` matches the Call 2 JSON schema in `docs/architecture/api.md`:
`{ system, axis, anchor_position, is_extreme, thumbnail, reframe_suggestions, sort_options, entries }`

## What this exposes to adjacent components

- S5 wraps `generateSpectrum` behind a Next.js `use cache` route handler; cache key derived from normalized concept + framing
- U4 triggers this after A1 resolves; receives `SpectrumResponse` to hand off to state
- S2 hydrates `spectrum` and `entries` slices from the response; `entryStates` initialized to `idle` for all entries at hydration

## ADR-worthy decisions

None. Two-schema separation (`CallTwoResponseSchema` vs. `Entry` state type) is an integration-level implementation pattern, not an architectural decision.

## Suggested next step

Wire A2 and S5 together in the Next.js route handler (Step 11 integration).

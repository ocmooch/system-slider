# Pre-Build Declaration — A2: Call 2 Spectrum Generation

> **Artifact format note:** A2 cannot be a browser artifact — the API key must never be in the client bundle (per `docs/architecture/api.md`). Like A1, this spike produces a Node.js evaluation script evaluated in the terminal. S5 (`use cache`) requires Next.js and is wired at integration, not here.

---

## Spike

**Goal:** Verify that a Call 2 prompt correctly generates a full spectrum response conforming to the JSON schema — including anchor facts, correct anchor placement, and `is_extreme` detection — for three representative concept inputs.

**Hardcoded input:** Three test concepts from `docs/.support-ref/.migration/example-responses.json`:
- `"Bicycle"` — mid-placement, is_extreme: false, mechanical complexity axis
- `"Observable Universe"` — is_extreme: true, anchor at high-end position, physical size axis
- `"Democracy"` — non-physical axis, participation axis, anchor at position 5

Mock responses are the existing example JSON objects (sans `_label`). Live path fires the real Anthropic API when `USE_LIVE_API=true`.

**Exit condition:** Running `node artifacts/a2-call-2/spike.js` executes all three test cases sequentially. Each response must:
1. Parse against the declared Zod schema without errors
2. Have `entries.length >= 3`
3. Have exactly one entry where `is_anchor === true`, at the index matching `anchor_position`
4. Have `facts !== null` only for the anchor entry; all other entries have `facts === null`
5. `"Observable Universe"` case: `is_extreme === true`

All five conditions must pass for all three cases. No live API calls in default mode.

---

## Dependencies

- [x] S1 — constants and schema — `spike complete`
- [x] A1 — Call 1 Pre-flight Validation — `spike complete`
- [x] `@anthropic-ai/sdk` — external; must be installed
- [x] `zod` — for schema validation; must be installed

---

## Scope

### In scope

- System prompt design for full spectrum generation (self-validation instruction, anchor placement rule, anchor facts requirement, context-aware search_term instruction, is_extreme detection)
- `SpectrumResponse` Zod schema matching the schema in `docs/architecture/api.md`
- JSON response parsing and Zod validation before returning — reject with a structured error rather than returning malformed output
- Mock simulation layer keyed by concept name (three example responses); fallback for unknown inputs
- Live Anthropic API path gated behind `USE_LIVE_API=true`
- Prompt caching marker on system prompt — Sonnet's activation threshold is 1024 tokens; the A2 system prompt will exceed it
- Two-tier axis principle encoded in system prompt (per `docs/adr/005-two-tier-axis.md`)
- User input passed in `user` turn only — never interpolated into system prompt

### Out of scope

| Excluded | Reason |
|---|---|
| S5 cache integration | `use cache` is a Next.js route handler concern — wired at integration, not in this Node.js spike |
| Rate limiting | Vercel Edge / Upstash middleware concern — wired at integration |
| Sort options shape validation | `SortOption` shape is TBD post-MDS; included as opaque `z.array(z.any())` in schema, `[]` in mocks |
| Streaming | Performance enhancement, not MVP; Call 2 is synchronous for the spike |
| Prompt engineering iteration | Step 12 — separate workstream after A2 route is wired |
| Framing parameter | Supported in function signature but not tested — mocks represent default framing only |

---

## Key implementation calls

- **Model: `claude-sonnet-4-20250514`** — specified in architecture doc; Sonnet for the full generation task (A1 used Haiku for simple classification)
- **Structured output via `output_config.format` with JSON schema** — same pattern as A1; guarantees schema-conformant JSON without string parsing
- **Prompt caching marker on system prompt** — A2 system prompt will be long enough (>1024 tokens) to hit Sonnet's cache threshold; pattern must be correct here
- **Zod validation on response** — parse before returning; throw a structured error if schema check fails; never hydrate state with unvalidated output
- **Mock keyed by exact concept string** — three known concepts map to example JSON responses; any unknown input gets a `_unsupported` stub so test failures are explicit, not silent
- **`valid: false` from A1 is a hard stop** — A2 is only called with a validated concept; A1 contract guarantees that; A2 does not re-validate input
- **`MAX_TOKENS_SPECTRUM` set to 6000** — upper-bound estimate from architecture doc (5000–6000); actual profiling is Step 12

---

## Provisional adapter contract

**Consumes:** `{ concept: string, framing?: string }` — validated concept from A1 output; framing optional (default framing used when absent)

**Exposes:** `generateSpectrum(concept: string, framing?: string): Promise<SpectrumResponse>`

where `SpectrumResponse` matches the Call 2 JSON schema in `docs/architecture/api.md`:
`{ system, axis, anchor_position, is_extreme, thumbnail, reframe_suggestions, sort_options, entries }`

---

## Open questions and risks

- **`MAX_TOKENS_SPECTRUM` profiling** — using 6000 as safe ceiling; actual profiling is Step 12 (prompt engineering)
- **Live response schema compliance** — mock layer validates prompt design concept; live API may deviate; Zod validation will catch and surface it

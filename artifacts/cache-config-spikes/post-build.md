# Post-Build Summary — Step 11: A2 + S5 + A1 Integration (Next.js Runtime)

**Date:** 2026-05-05
**Branch:** `feature/step11-a2-s5-nextjs` (A2/S5); `api-verification-pass01` (A1)
**Status:** Complete — A2, S5, and A1 promoted to `built`

---

## What was built

The first real Next.js app layer: a `POST /api/spectrum` route handler backed by a cached spectrum generator, wired together from the A2 and S5 spike artifacts. No browser artifact — this session produces production-path server code.

**New files:**

| File | Purpose |
|---|---|
| `lib/spectrum/types.ts` | Zod schema (`SpectrumResponseSchema`, `EntrySchema`) — replaces A2 spike's manual `validateShape()` at ingestion boundary |
| `lib/spectrum/generate.ts` | `generateSpectrum(concept, framing)` wrapped in `unstable_cache` — Anthropic call + Zod parse, logs `[A2]` only on cache miss |
| `lib/spectrum/cache.ts` | `normalizeKey(concept, framing?)` + `getCachedSpectrum(concept, framing?)` — normalization wrapper; the stable swap boundary for Redis/Upstash |
| `app/api/spectrum/route.ts` | POST handler: validates request body, calls `getCachedSpectrum`, returns JSON or structured error |
| `next.config.ts` | Next.js 15 App Router config (no experimental flags required) |
| `tsconfig.json` | TypeScript config; `@/*` alias maps to project root |
| `app/layout.tsx` | Minimal root layout — app shell placeholder, not yet functional UI |
| `app/page.tsx` | Root page placeholder — UI wiring is a later step |

**Dependency additions:** `next`, `react`, `react-dom`, `zod`, `typescript`, `@types/*`

### A1 wiring

| File | Purpose |
|---|---|
| `lib/validate/types.ts` | Zod schema (`ValidateApiResponseSchema`) for the raw Haiku response; `ValidateResult` public type (`valid`, `corrected_input`, `suggestions`) |
| `lib/validate/validate.ts` | `validateInput(input)` — mock simulation layer (CLEAN/CORRECTED/AMBIGUOUS/GIBBERISH cases) + live Haiku API path gated behind `USE_LIVE_API=true`; model `claude-haiku-4-5-20251001` |
| `app/api/validate/route.ts` | POST handler: enforces 200-char limit and empty-string reject at route boundary before calling `validateInput`; returns JSON |

---

## Exit condition

**Met.**

The exit condition carried forward from the S5 pre-build: *"Repeated calls for the same concept+framing return the cached response and confirm no second invocation of the Call 2 handler."*

Verified via server-side `[A2]` log — the line only appears when `generateSpectrumImpl` executes (cache miss). Cache hits produce no log.

**Verification transcript (dev server, mock mode):**

| Call | Input | Log fired? | Result |
|---|---|---|---|
| 1 | `POST /api/spectrum { concept: "Bicycle" }` | ✓ `[A2] generating spectrum: "bicycle"` | `{ system: "Human-powered vehicles", ... }` |
| 2 | `POST /api/spectrum { concept: "BICYCLE" }` | — (cache hit) | identical response |
| 3 | `POST /api/spectrum { concept: "Bicycle" }` | — (cache hit) | identical response |
| 4 | `POST /api/spectrum { concept: "Democracy" }` | ✓ `[A2] generating spectrum: "democracy"` | `{ system: "Systems of collective decision-making", ... }` |
| 5 | `POST /api/spectrum { concept: "Bicycle", framing: "by environmental impact" }` | ✓ `[A2] generating spectrum: "bicycle" (framing: "by environmental impact")` | `{ system: "Human-powered vehicles", ... }` |
| 6 | Same as call 5 (repeated) | — (cache hit) | identical response |

All five S5 spike cache semantics confirmed in the Next.js runtime:
1. ✓ Repeated call → cache hit, handler invoked once
2. ✓ Distinct concepts → independent cache entries, each invokes handler once
3. ✓ Case/whitespace variants → same cache entry, handler invoked once
4. ✓ Absent and empty-string framing → normalized to `''` → same key
5. ✓ Same concept, distinct framings → distinct cache entries

**Validation layer verified:**

| Input | Response |
|---|---|
| `{ concept: "" }` | 400 |
| `{}` (missing concept) | 400 |
| `{ concept: "Quasar" }` (no mock, mock mode) | 500 with structured error message |

**Build verified:** `next build` succeeds. Route `/api/spectrum` compiled as `ƒ (Dynamic)` — server-rendered on demand, as expected.

### A1 exit conditions

All six A1 exit conditions verified in dev server (mock mode):

| Call | Input | Result |
|---|---|---|
| 1 | `POST /api/validate { input: "Bicycle" }` | `{valid:true, corrected_input:"Bicycle", suggestions:[]}` (CLEAN) |
| 2 | `POST /api/validate { input: "Bycicle" }` | `{valid:true, corrected_input:"Bicycle", suggestions:[]}` (CORRECTED) |
| 3 | `POST /api/validate { input: "Mercury" }` | `{valid:true, corrected_input:"Mercury", suggestions:["Mercury (planet)", "Mercury (element)", "Mercury (Roman god)", "Mercury (car brand)"]}` (AMBIGUOUS) |
| 4 | `POST /api/validate { input: "xzqwerty12345" }` | `{valid:false, corrected_input:"xzqwerty12345", suggestions:[]}` (GIBBERISH) |
| 5 | `POST /api/validate { input: "" }` | `400 {error:"input must not be empty"}` (route-level reject) |
| 6 | `POST /api/validate { input: "x".repeat(201) }` | `400 {error:"input must not exceed 200 characters"}` (route-level reject) |

`[A1]` log fires for calls 1–4 (validated inputs reaching `validateInput`). Empty string and 201-char rejected at route boundary before `validateInput` is called.

---

## Implementation calls

| Decision | Choice | Rationale |
|---|---|---|
| `unstable_cache` instead of `use cache` | `unstable_cache(['spectrum'], { revalidate: false })` from `next/cache` | `use cache` directive requires Next.js canary; not available in stable 15.x. `unstable_cache` provides identical per-invocation caching semantics on the stable release. Adapter boundary unchanged. |
| `framing` normalized to `''` (not `undefined`) before cache call | `normalizedFraming = framing ? framing.trim().toLowerCase() : ''` | Ensures absent and empty-string framing serialize identically as `unstable_cache` arguments — prevents a spurious cache miss when one caller passes `undefined` and another omits the arg |
| `revalidate: false` | No TTL | Spectrum responses are deterministic per concept+framing — no need to revalidate. Invalidation happens at deployment (Next.js Data Cache clears on new build). |
| Zod at ingestion, not at state | `SpectrumResponseSchema.parse(parsed)` in `generate.ts`; state types are a separate concern | Carries forward A2 post-build decision: `CallTwoResponseSchema` (strict, validates Call 2 contract including `facts: null` for non-anchors) lives at ingestion; state types are looser and allow facts to appear after Call 3 fills them in |
| `generateSpectrumImpl` as internal function; `generateSpectrum` as the cached export | Internal function never exported | `unstable_cache` wraps the implementation cleanly; callers always go through the cached path; no accidental bypass possible |
| Mock responses keyed by normalized concept | `MOCK_RESPONSES['bicycle']`, not `'Bicycle'` | Mock lookup happens after normalization — eliminates a class of case-mismatch bugs in mock mode |
| `output_config` type extension via intersection | `Anthropic.MessageCreateParamsNonStreaming & { output_config?: ... }` | `output_config.format.json_schema` is not yet in SDK types (v0.55.1); SDK forwards unknown fields to the API at runtime; intersection preserves type safety for all other fields |
| Route path: `/api/spectrum` | Semantic REST path | Matches the cached function name (`getCachedSpectrum`); more readable than `/api/call2` in logs and curl output |
| Structured error responses in route handler | `NextResponse.json({ error: string }, { status })` | Consistent error shape for future client consumption; error message surfaces actionable context (missing field name, mock gap message) |

---

## Divergences from spike declarations

| Item | Spike declaration | What happened |
|---|---|---|
| S5 `use cache` directive | S5 pre-build: "actual `use cache` integration deferred to Step 11" | Replaced by `unstable_cache` — stable equivalent. Semantics identical; adapter boundary unchanged. `use cache` remains the intended production pattern if canary adoption is warranted. |
| S5 `cache.get` / `cache.set` interface | S5 spike post-build: "Map replaced by `use cache` directive; `normalizeKey` is the stable swap boundary" | `cache.get`/`cache.set` not present in production code — `unstable_cache` makes them unnecessary. `normalizeKey` is still the stable boundary; Redis/Upstash swap adds explicit `get`/`set` calls behind it. |
| Zod not in A2 spike | A2 post-build: "Zod is the production replacement" | Zod installed and wired at ingestion — divergence resolved. |
| No pre-build declaration for Step 11 | Spike protocol requires pre-build | Step 11 is an integration step, not a spike — pre-build protocol was not applied. Spike declarations for A2 and S5 served as the specification input. |

---

## Adapter contracts

### A2 — Call 2: Spectrum Generation

**Status: Provisional → Built** (integration verified; not yet verified against live API)

**Consumes:** `{ concept: string, framing?: string }` — validated concept from A1; framing optional

**Exposes:** `generateSpectrum(concept: string, framing: string): Promise<SpectrumResponse>`
- `concept` and `framing` are pre-normalized (lowercase, trimmed) — callers should always go through `getCachedSpectrum`, not `generateSpectrum` directly
- Throws if no mock response exists (mock mode) or if Zod parse fails (live mode)

**Route:** `POST /api/spectrum` — accepts `{ concept: string, framing?: string }`, returns `SpectrumResponse` JSON

### A1 — Call 1: Pre-flight Validation

**Status: Provisional → Built** (integration verified; live Haiku classification deferred to when API credits are available)

**Consumes:** `input: string` — raw user text; 200-char limit enforced at route boundary before `validateInput` is called

**Exposes:** `validateInput(input: string): Promise<{ valid: boolean, corrected_input: string, suggestions: string[] }>`
- `valid` — `true` for CLEAN, CORRECTED, AMBIGUOUS; `false` only for GIBBERISH
- `corrected_input` — normalized for CLEAN; corrected spelling for CORRECTED; normalized for AMBIGUOUS; input as-is for GIBBERISH
- `suggestions` — `[]` for CLEAN, CORRECTED, GIBBERISH; 2–4 disambiguation strings for AMBIGUOUS

**Route:** `POST /api/validate` — accepts `{ input: string }`, returns `ValidateResult` JSON

### S5 — Server-side Cache

**Status: Provisional → Built** (integration verified; Redis/Upstash swap not yet executed)

**Exposes:**
- `normalizeKey(concept: string, framing?: string): string` — stable swap boundary
- `getCachedSpectrum(concept: string, framing?: string): Promise<SpectrumResponse>` — normalized cache entry point

**Cache key structure:** `concept.trim().toLowerCase()` when no framing; `concept:framing` (both normalized) when framing is present and non-empty

**Swap path (Redis/Upstash):** Replace `unstable_cache` in `generate.ts` with explicit `cache.get(normalizeKey(concept, framing))` / `cache.set(...)` calls backed by Upstash Redis client. All other files unchanged.

---

## What this exposes to adjacent components

- **A1 wiring (Step 11 remainder):** A1 (`validateInput`) gets its own route — `POST /api/validate` — following the same pattern. Route calls `validateInput` from a `lib/validation/` module; no caching needed (A1 is idempotent per input, not worth caching).
- **U4 integration:** U4's "building" state sends a fetch to `POST /api/spectrum` with the A1-resolved concept and optional framing. Response flows into S2 state hydration (`spectrum` + `entries` slices; `entryStates` initialized to `idle`).
- **S4 (`fetchEntryImage`):** `search_term` fields on every entry are now available at the route response boundary. S4 will be called per-entry from the client as users approach entries.
- **S3 (Request Queue):** `entry.id` values from the spectrum response are the deduplication keys for Call 3 enqueueing. Format confirmed: kebab-case strings.
- **S2 hydration invariant:** Two-schema separation holds — `SpectrumResponseSchema` validates at ingestion (`facts: null` for non-anchors is a response contract); the state `Entry` type allows facts after Call 3 runs. Nothing in this integration changes that.

---

## Open questions carried forward

| Question | Notes |
|---|---|
| `use cache` canary adoption | If the project upgrades to Next.js canary before shipping, `use cache` is the preferred pattern — swap requires removing `unstable_cache` wrapper and adding `'use cache'` directive inside `generateSpectrumImpl`. `getCachedSpectrum` and `normalizeKey` are unchanged. |
| `unstable_cache` across Vercel serverless instances | `unstable_cache` uses the Next.js Data Cache which is shared across serverless instances via the file system cache on Vercel. Behavior confirmed in dev; production behavior on Vercel should be verified at deployment. |
| Live API path | `USE_LIVE_API=true ANTHROPIC_API_KEY=<key> npm run dev` activates the live Anthropic path. Not tested this session — Step 12 (prompt engineering) is the live API workstream. |
| `CACHE_MAX_SIZE` review | Still 100 in constants; Redis/Upstash eviction design is a Step 11 / post-MVP concern. `unstable_cache` has no cap — platform-managed. |

---

## ADR-worthy decisions

**`unstable_cache` over `use cache`** — the substitution is significant enough that a brief ADR may be worth cutting if the project tracks the `use cache` canary path as a future migration target. No ADR filed this session; the decision is recorded here and in the commit message.

---

## Suggested next steps

1. **Open PR** — merge `api-verification-pass01` → `dev` to land A1; then open Step 11 PR or merge `feature/step11-a2-s5-nextjs` into `dev` if not yet merged.
2. **Step 12** — prompt engineering iteration with live API against the now-real routes (`/api/validate` + `/api/spectrum`).

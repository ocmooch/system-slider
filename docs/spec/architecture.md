> Module of `docs/spec.md`. See `../spec.md` for Overview, Key Invariants, Development Status, and Doc Map.

# Logical Architecture & API Routes

This module covers the internal architectural pieces (S1–S5) and the public API routes (A1–A3). For component contracts and design vision, see `components.md`. For state/types/constants reference, see `data.md`. For adapter-pattern doctrine and integration-debugging protocol, see `../architecture.md` (note: distinct file at the docs root).

---

## Logical Architecture

### S1 — Constants & Schema

**File:** `app/constants.ts`  
**Status:** integrated

All named constants for the app. No magic numbers in component or hook logic — always import from here. See `data.md` § Constants for the full table.

**See also:** `app/constants.ts` | `lib/spectrum/types.ts` | `lib/validate/types.ts` | `lib/facts/types.ts`

---

### S2 — State Management

**Files:** `app/state/types.ts`, `app/state/reducer.ts`, `app/state/AppStateProvider.tsx`  
**Status:** integrated  
**Contract:** provisional

`useReducer` + `useContext` behind the `useAppState` / `useAppDispatch` hooks. No component calls `useContext` directly. If Zustand becomes warranted, it is a one-file swap behind the adapter boundary. See ADR-004.

- `surfaceMode` (the input phase's display mode) lives in `input` slice — it is a function of validation outcome, not a UI concern
- `spectrum.loadingStatus` lives in `spectrum` slice — describes data readiness
- `entryStates` are per-entry fields on `AppEntry[]` (O(1) access by index, linear scan acceptable at `ENTRY_COUNT` scale)
- `framingId` was considered for cache keying; implementation uses `framing` string directly

**See also:** `app/state/types.ts` | `app/state/reducer.ts` | `app/state/AppStateProvider.tsx` | `docs/adr/004-state-management.md`

---

### S3 — Request Queue (useFactsQueue)

**File:** `app/hooks/useFactsQueue.ts`  
**Status:** integrated  
**Contract:** provisional

Manages debounced, batched facts loading. Observes `snappedIndex` and fires batched `/api/facts` calls after `FACTS_DEBOUNCE_MS` of scroll inactivity.

**Options:** `snappedIndex`, `entries`, `system`, `axis`, `framing`, `dispatch`

**Behavior:**

- Debounce: `FACTS_DEBOUNCE_MS` (500ms) — clears on each scroll event
- Batch: active entry first, then neighbors within `PRELOAD_WINDOW`, capped at `FACTS_BATCH_SIZE` (3)
- Idempotent: skips entries whose `factsState` is not `'idle'`
- Clears in-flight requests when `system` changes (new spectrum loaded)
- Dispatches `SET_ENTRY_FACTS_LOADING` then `SET_ENTRY_FACTS` per entry

**See also:** `app/hooks/useFactsQueue.ts` | `docs/architecture/api.md` | `docs/adr/006-facts-framing-aware.md`

---

### S4 — Image Sourcing (fetchEntryImage)

**File:** `lib/images/fetchEntryImage.ts`  
**Status:** integrated  
**Contract:** provisional

**Signature:** `fetchEntryImage(searchTerm: string): Promise<{ url: string | null, fromCache: boolean }>`

Client-side Wikimedia Commons API adapter. Used by `useImageLoader` hook (`app/hooks/useImageLoader.ts`).

**Behavior:**

- Queries Wikimedia Commons search API with `origin=*` CORS header
- Accepts `.jpg`, `.png`, `.webp` only; strips query strings before extension check
- Prefers `thumburl` (480px) over source URL
- Results sorted by `page.index`, not object key order
- Cache: `sessionStorage` prefix `s4:img:`; null results cached as `__null__` sentinel
- Transient network / HTTP 5xx errors are NOT cached — only resolved fetches (success or confirmed null)
- `search_term` descriptiveness is load-bearing; shallow terms produce poor hit rates

**Managed by `useImageLoader`:** `app/hooks/useImageLoader.ts` — preloads `PRELOAD_WINDOW` entries before and after `snappedIndex`; idempotent; clears on system change.

**See also:** `lib/images/fetchEntryImage.ts` | `app/hooks/useImageLoader.ts` | `docs/architecture/api.md`

---

### S5 — Server-side Cache

**Files:** `lib/spectrum/cache.ts`, `lib/spectrum/generate.ts`  
**Status:** integrated  
**Contract:** provisional

Wraps `generateSpectrum` via Next.js `unstable_cache`. Cache key is `[concept, framing]` (both normalized to lowercase + trimmed before keying). Ensures case/whitespace variants share a cache entry.

- Cache interface: `getCachedSpectrum(concept, framing)` → `SpectrumResponse`
- In-memory process-local cache; note: not valid on Vercel serverless across invocations — production upgrade path is Redis / Upstash (planned Phase 5, Step 19)
- `unstable_cache` is the current implementation; interface is stable regardless of backing store

**See also:** `lib/spectrum/cache.ts` | `lib/spectrum/generate.ts`

---

## API Routes

### A1 — POST /api/validate

**File:** `app/api/validate/route.ts`  
**Adapter:** `lib/validate/validate.ts` → `validateInput()`  
**Model:** `claude-haiku-4-5`, max 256 tokens  
**Status:** integrated  
**Contract:** verified (promoted 2026-05-04)

**Request:** `{ input: string }` — max 200 chars enforced at boundary

**Response:** `{ valid: boolean, corrected_input: string, suggestions: string[] }`

**Status codes:** 400 (bad JSON, missing input, empty, >200 chars) | 500 (adapter error)

**Contract rules:**
- `valid: true` for CLEAN, CORRECTED, AMBIGUOUS — any recognizable concept
- `valid: false` for GIBBERISH only (completely unintelligible input)
- `corrected_input`: normalized for CLEAN/AMBIGUOUS; corrected spelling for CORRECTED
- `suggestions`: `[]` for CLEAN/CORRECTED; 2–4 disambiguation strings for AMBIGUOUS

**Security:** Input only in user turn; never interpolated into system prompt. Length cap enforced before forwarding to Claude.

**Mock keys:** `bicycle` (CLEAN), `bycicle` (CORRECTED → Bicycle), `mercury` (AMBIGUOUS, 4 options), `xzqwerty12345` (GIBBERISH). Unrecognized inputs default to `{ valid: true, corrected_input: input, suggestions: [] }`.

**See also:** `app/api/validate/route.ts` | `lib/validate/validate.ts` | `lib/validate/types.ts`

---

### A2 — POST /api/spectrum

**File:** `app/api/spectrum/route.ts`  
**Adapter:** `lib/spectrum/cache.ts` → `getCachedSpectrum()` → `lib/spectrum/generate.ts` → `generateSpectrum()`  
**Model:** `claude-sonnet-4-6`, max 6000 tokens  
**Status:** integrated  
**Contract:** provisional

**Request:** `{ concept: string, framing?: string }`

**Response:** `SpectrumResponse` — see `data.md` § Data Types

**Status codes:** 400 (bad JSON, missing concept, invalid framing) | 500 (adapter error)

**Security:** Rate limiting required (Vercel Edge or Upstash — planned Phase 5, Step 18). Input only in user turn. Response validated against Zod schema before state hydration. See ADR-012.

**Caching:** `unstable_cache` wrapper; normalized concept + framing as cache key.

**Claude prompt rules:**
- Self-validation required: "Is this system meaningful? Genuine peers? Coherent?"
- Anchor placement: `Math.round(entries.length / 2)` default; set `is_extreme: true` for naturally extreme concepts
- Two-tier axis: primary axis orients (natural, grounding); reframes are surprising, not incremental — see ADR-005
- `search_term` per entry: context-aware, selected by Claude based on label AND system/axis; descriptiveness is load-bearing
- Anchor entry: `facts` = one sentence, axis-aware. All other entries: `facts: null`
- `sort_options`: 3 per spectrum; each `{ label, description, entry_order: string[] }`; Claude supplies the ordered entry ID sequence — see ADR-013

**Mock keys:** `bicycle`, `observable universe`, `democracy`.

**See also:** `app/api/spectrum/route.ts` | `lib/spectrum/generate.ts` | `lib/spectrum/types.ts` | `lib/spectrum/cache.ts` | `docs/architecture/api.md` | `docs/adr/005-two-tier-axis.md` | `docs/adr/007-entry-count-cap.md` | `docs/adr/012-prompt-injection-mitigation.md`

---

### A3 — POST /api/facts

**File:** `app/api/facts/route.ts`  
**Adapter:** `lib/facts/generate.ts` → `generateFacts()`  
**Model:** `claude-haiku-4-5`, max 1200 tokens  
**Status:** integrated  
**Contract:** provisional

**Request:** `{ entries: FactsEntryInput[], system: string, axis: string, framing?: string }`  
`FactsEntryInput: { id: string, label: string, position: number }`

**Response:** `{ results: Array<{ id: string, facts: string }> }`

**Status codes:** 400 (bad JSON, batch exceeds `FACTS_BATCH_SIZE`) | 500 (adapter error)

**Claude prompt rules:**
- One fact per entry; one sentence; axis-aware
- Written through framing lens if `framing` is provided
- Facts for the same entry differ by framing — cache key must include framing

**Caching:** Cache-check-first before calling (caller responsibility). Cache key: `entryId:framingId`. Reframing invalidates cached facts for all entries.

**Mock keys:** `kick-scooter`, `skateboard`, `unicycle` (with and without framing suffix).

**See also:** `app/api/facts/route.ts` | `lib/facts/generate.ts` | `lib/facts/types.ts` | `docs/adr/006-facts-framing-aware.md` | `docs/adr/012-prompt-injection-mitigation.md`

---

## Developer Tooling (Phase 7)

Active only when `NEXT_PUBLIC_DEV_TOOLS=true`. No dev-tooling code affects the production runtime.

---

### TuningContext

**File:** `app/state/TuningContext.tsx`  
**Provider:** `<TuningProvider>` wraps the full app in `page.tsx`  
**Hook:** `useTuningContext()` (raw) | `useTuning()` (safe fallback to defaults, at `app/hooks/useTuning.ts`)

Manages two independent slices of dev state:

**Feel values (`TuningValues`)** — runtime-adjustable equivalents of the named constants in `app/constants.ts`. Initialized from those constants via `DEFAULT_TUNING`. The RAF loop in `StarField` reads from refs synced to these values, so changes take effect within one frame without remounting.

**Exit conditions (`ExitConditionRegistry`)** — per-scope evaluation state. Keyed `Record<scopeId, ExitConditionResult[]>`. Each result: `{ id, label, passed: boolean | null, note? }`. Initialized by `TuningPanel` on mount via `initExitConditions(scope, conditions)`. Independent of feel values; not reset by `reset()`.

**Context API:**

| Method | Description |
|---|---|
| `set(key, value)` | Update a single `TuningValues` key |
| `reset()` | Reset all feel values to `DEFAULT_TUNING` |
| `initExitConditions(scope, conditions)` | Register exit conditions for a scope (call on mount) |
| `setExitCondition(scope, id, passed, note?)` | Update a single condition's evaluation state |
| `resetExitConditions(scope)` | Clear all passed/note state for a scope |

**See also:** `app/state/TuningContext.tsx` | `app/hooks/useTuning.ts` | `docs/adr/014-tuning-export-format.md`

---

### TuningPanel

**File:** `app/components/dev/TuningPanel.tsx`  
**Guard:** `NEXT_PUBLIC_DEV_TOOLS === 'true'` — returns null otherwise  
**CSS:** `app/globals.css` (dev tuning panel section)

React dev overlay rendered in `page.tsx` outside `AppStateProvider` but inside `TuningProvider`. Structured as collapsible scope blocks (one per component with feel values). Currently active scope: U6 (star field canvas).

**Each ScopeBlock contains:**
- Feel value sliders/toggles (read from `TuningContext`, write via `set()`)
- Exit conditions subsection — tri-state evaluator (null / pass / fail) per condition; failure note textarea; scope badge summarizing pass/fail count

**Exit condition definitions** — static, co-located in `TuningPanel.tsx` as `SCOPE_EXIT_CONDITIONS`. Sourced verbatim from each spike's `pre-build.md` exit condition section. Registered into `TuningContext` on mount.

**Export footer** — generates a `TuningExport` JSON payload and copies to clipboard. Also POSTs to `/api/dev/tuning-export` for disk persistence. See TuningExport schema below.

**See also:** `app/components/dev/TuningPanel.tsx` | `app/globals.css`

---

### TuningExport schema

Sentinel: `"schema": "tuning-export/v1"` — used by the `tuning-export-handler` skill to detect and route the payload.

```typescript
type ExportStatus = 'values-ready' | 'prompt-only' | 'exit-conditions-met' | 'in-progress'

type TuningExport = {
  schema: 'tuning-export/v1'
  meta: {
    timestamp: string             // ISO 8601
    scope: string                 // e.g. "u6"
    scope_label: string           // e.g. "star field canvas"
    context: 'spike' | 'app'
    artifact_id: string | null    // non-null when context = 'spike'
  }
  status: ExportStatus            // auto-suggested from condition state; developer-overridable
  exit_conditions: {
    conditions: ExitConditionResult[]
    all_passed: boolean
    any_evaluated: boolean
  }
  values: {
    changed: Record<string, unknown>   // keys deviating from DEFAULT_TUNING
    unchanged: string[]
    defaults: Record<string, unknown>  // default value for each changed key
  }
  prompt: string | null              // developer free-text; required for 'prompt-only'
}
```

**Status auto-suggestion logic:**
- All conditions passed → `exit-conditions-met`
- Any failed + values changed → `values-ready`
- Any failed + no values changed → `prompt-only`
- Any condition unevaluated → `in-progress`

**Session files** written to `docs/tuning-sessions/YYYY-MM-DD-{scope}-{timestamp}.json`.

**See also:** `docs/adr/014-tuning-export-format.md` | `.claude/skills/tuning-export-handler/SKILL.md`

---

### POST /api/dev/tuning-export

**File:** `app/api/dev/tuning-export/route.ts`  
**Guard:** Returns 404 if `NEXT_PUBLIC_DEV_TOOLS !== 'true'`

Accepts a `TuningExport` JSON body, validates the `schema` sentinel, and writes to `docs/tuning-sessions/YYYY-MM-DD-{scope}-{timestamp}.json`. Creates the directory if absent. Returns `{ path: string }`.

Called silently by `TuningPanel` after clipboard copy — failure is swallowed, clipboard is always the primary delivery mechanism.

**See also:** `app/api/dev/tuning-export/route.ts` | `docs/tuning-sessions/`

# system-slider — App Specification

> Version 1.2.1 | Phase 4 — Polish (in progress) | Last updated 2026-05-08

This document is the canonical reference for what system-slider is, how it is structured, and what state it is in. It covers interfaces, types, constants, invariants, and development status. It does not cover rationale (see `docs/adr/`), session history (see `docs/_progress.md`), working practices (see `docs/methodology.md`), or API design detail (see `docs/architecture/api.md`).

Use this document for: component interface lookup, type reference, constant values, invariant rules, and build status. Grep any `## Section N` or `### U1` / `### S1` / `### A1`-style heading to find the offset for a targeted read window.

---

## Section 1 — Overview

system-slider is a horizontally-scrolling, snapping entry slider. The user types a concept; the app generates a spectrum of related entries positioned along a thematic axis; the user navigates the spectrum spatially, reading facts about each entry. Entries can be re-framed with an alternate lens to produce a new spectrum.

**Framework:** Next.js 15, App Router, TypeScript  
**State:** `useReducer` + `useContext` via `useAppState` hook  
**Styling:** Tailwind CSS  
**Scroll:** Custom `useSliderScroll` hook  
**Canvas:** Vanilla canvas API (star field — U6)  
**AI:** Anthropic API via `@anthropic-ai/sdk`  
**Images:** Wikimedia Commons via `fetchEntryImage` adapter  
**Hosting:** Vercel  
**Container:** Docker (`node:lts-slim`)

**Current position:** Phase 3 (API Integration) complete. Phase 4 (Polish) next: U6 star field, mobile testing, performance audit, demo polish. Phase 5 (Hosting & Caching) planned: rate limiting, Redis/Upstash cache swap, CACHE_MAX_SIZE review.

---

## Section 2 — Design Vision

### Background

Fullscreen dark space. A parallax star field rendered on canvas across `STAR_LAYERS` depth layers, each layer offset at different rates relative to scroll delta. The effect suggests travel through a system, not scrolling a list. Stars exist on canvas only — no DOM elements. Toggled via `ENABLE_STAR_FIELD` constant; currently `true`.

### Foreground

Each entry is a floating presence — a transparent-background image (or styled fallback) centered on screen. The active entry is large and prominent; neighbors are visible but recessed via scale and opacity falloff. Traversal is spatial, not sequential.

### Active entry behavior

- Centered horizontally; visually featured
- When facts panel opens: image scales down smoothly (CSS transition) to make room for text
- Facts panel appears after `FACTS_DEBOUNCE_MS` of scroll inactivity; toggled independently via menu
- Facts panel closes automatically on scroll

### Anchor entry

- The user's original input concept; its `position` is `anchor_position` in the spectrum response
- Does not change based on scroll
- Persistent thumbnail in the bottom-left corner; doubles as the menu trigger
- Anchor facts are included in the Call 2 response — available on first render

### Orientation

- Desktop / landscape: horizontal scroll; entry stride = `ENTRY_STRIDE`
- Portrait mobile: vertical scroll; entry stride = `ENTRY_STRIDE_PORTRAIT`
- Scroll direction switches via media query; layout adjusts accordingly

---

## Section 3 — State

### AppState shape

```typescript
AppState {
  input: InputState
  spectrum: SpectrumState
  entries: AppEntry[]
  framingHistory: string[]        // ordered, newest first; capped at MAX_FRAMING_HISTORY
  ui: UIState
}

InputState {
  phase: 'idle' | 'validating' | 'corrected' | 'ambiguous' | 'building'
  raw: string
  corrected: string
  suggestions: string[]
  error: string | null
}

SpectrumState {
  system: string
  axis: string
  anchorPosition: number
  isExtreme: boolean
  framing: string | null
  reframeSuggestions: string[]
  sortOptions: SortOption[]
  activeSort: SortOption | null   // null = default axis order active
}

UIState {
  appPhase: 'input' | 'slider'
  activeIndex: number             // 0-based; set to anchorPosition - 1 on spectrum load
  factsVisible: boolean
  menuOpen: boolean
  menuView: 'actions' | 'reframe' | 'history' | 'sort'
}
```

### Actions

| Action | Payload | Effect |
|---|---|---|
| `SET_APP_PHASE` | `phase: 'input' \| 'slider'` | Sets `ui.appPhase` |
| `SET_INPUT_STATE` | `patch: Partial<InputState>` | Merges patch into `input` |
| `SET_SPECTRUM` | `spectrum: SpectrumState`, `entries: AppEntry[]` | Sets spectrum + entries; resets `activeIndex` to `anchorPosition - 1`, clears `factsVisible` + `menuOpen` + `menuView` |
| `SET_ACTIVE_INDEX` | `index: number` | Sets `ui.activeIndex` |
| `SET_ENTRY_IMAGE` | `id`, `url: string \| null`, `state: imageState` | Updates matching entry's `imageUrl` and `imageState` |
| `SET_ENTRY_FACTS_LOADING` | `id` | Sets matching entry's `factsState` to `'loading'` |
| `SET_ENTRY_FACTS` | `id`, `facts: string` | Sets matching entry's `facts` and `factsState` to `'loaded'` |
| `SET_FACTS_VISIBLE` | `visible: boolean` | Sets `ui.factsVisible` |
| `SET_MENU_OPEN` | `open: boolean` | Sets `ui.menuOpen`; resets `menuView` to `'actions'` on close |
| `SET_MENU_VIEW` | `view: menuView` | Sets `ui.menuView` |
| `ADD_FRAMING` | `framing: string` | Prepends to `framingHistory`; trims to `MAX_FRAMING_HISTORY` |
| `APPLY_SORT` | `sortOption: SortOption` | Reorders `entries` by `sortOption.entry_order`; updates `spectrum.anchorPosition` and `ui.activeIndex` to match new positions; sets `spectrum.activeSort`; clears `factsVisible` |
| `CLEAR_SORT` | — | Restores `entries` to ascending `position` order; updates `anchorPosition` and `activeIndex`; clears `spectrum.activeSort` |
| `RESET` | — | Returns to `initialState` |

### State invariants

- `entries.length` is the authoritative entry count — never `ENTRY_COUNT` inline
- `ui.activeIndex` is 0-based; `spectrum.anchorPosition` is 1-based
- Scroll position lives in `useRef` inside `useSliderScroll`; promoted to `ui.activeIndex` only on snap
- `framingHistory` is prepend-only, capped; never mutated in place

---

## Section 4 — Components

### U1 — Scroll Engine (useSliderScroll)

**File:** `app/hooks/useSliderScroll.ts`  
**Status:** integrated  
**Contract:** provisional

**Returns:**

| Name | Type | Purpose |
|---|---|---|
| `snappedIndex` | `number` | Current snapped entry index (0-based) |
| `stageRef` | `ref` | Attach to the scroll stage element |
| `trackRef` | `ref` | Attach to the entry track |
| `chromeThumbRef` | `ref` | Attach to chrome thumb |
| `chromeTrackRef` | `ref` | Attach to chrome track |
| `stageHandlers` | `object` | `onPointerDown`, `onPointerMove`, `onPointerUp`, `onPointerCancel`, `onWheel` |
| `onThumbPointerDown` | `fn` | Starts chrome thumb drag |
| `onTrackPointerDown` | `fn` | Snaps to clicked track ratio |
| `snapTo` | `fn(index)` | Programmatic snap |

**Key behavior:**

- RAF-based animation loop; writes `transform: translateX()` on the track every frame — no React state during scroll
- Two explicit modes: `momentum` (velocity-driven deceleration) and `lerp` (snap resolution) — see ADR-002
- All input sources (pointer drag, wheel, chrome drag, programmatic) set velocity or target and return; the loop resolves — see ADR-002
- Tap detection: `!hasDragged && sameEntry` → toggle facts; `!hasDragged && differentEntry` → snap to tapped entry
- Between-card tap resolves from click position relative to current scroll: `posFromClick = S.pos + (pointerStartX - vw/2) / ENTRY_STRIDE`
- Chrome drag: coupled to scroll position; snap resolves on release — see ADR-009
- Chrome position derived from `currentIndex` at render time — no separate state — see ADR-008
- Portrait mode: switches scroll axis to vertical; uses `ENTRY_STRIDE_PORTRAIT`
- Wheel: `deltaX` or `deltaY` depending on portrait flag → stepwise navigation

**Feel values (confirmed MDS):** `DRAG_FRICTION`, `WHEEL_FRICTION`, `SNAP_LERP`, `CHROME_LERP`, `VELOCITY_CAP`, `DRAG_THRESHOLD` — see Section 8

**See also:** `app/hooks/useSliderScroll.ts` | `docs/adr/002-animation-loop-modes.md` | `docs/adr/003-scroll-position-ref.md` | `docs/adr/008-chrome-position-source.md` | `docs/adr/009-chrome-drag-coupled.md`

---

### U2 — Slider Chrome (SliderChrome)

**File:** `app/components/SliderChrome.tsx`  
**Status:** integrated  
**Contract:** provisional

**Props:** `thumbRef`, `trackRef`, `onThumbPointerDown`, `onTrackPointerDown`

Renders a fixed bottom chrome bar: a thin track with a draggable thumb. All interaction is passed through from `useSliderScroll`. The component owns no scroll state. Thumb position is a CSS transform applied by the animation loop, not React state.

**See also:** `app/components/SliderChrome.tsx` | `docs/adr/009-chrome-drag-coupled.md` | `docs/adr/008-chrome-position-source.md`

---

### U3 — Entry Card (EntryCard)

**File:** `app/components/EntryCard.tsx`  
**Status:** integrated  
**Contract:** provisional

**Props:** `entry: AppEntry`, `distanceFromCenter: number`, `isActive: boolean`, `factsVisible: boolean`

- Scale: `1 - distanceFromCenter × SCALE_FALLOFF`
- Opacity: `1 - distanceFromCenter × OPACITY_FALLOFF`
- `distanceFromCenter` is a continuous float from the animation loop — not a discrete index
- Image states: `idle` → `loading` (shimmer animation) → `loaded` → `error` (styled fallback)
- When `isActive && factsVisible && entry.facts`: facts panel slides in; image scales to `IMAGE_SCALE_WHEN_FACTS` (CSS transition, `FACTS_TRANSITION_DURATION`)
- Image area uses `transform: scale()` with `transform-origin: top center`; wrap height animates separately

**See also:** `app/components/EntryCard.tsx`

---

### U4 — Input Flow (InputFlow)

**File:** `app/components/InputFlow.tsx`  
**Status:** integrated  
**Contract:** provisional

Owns the full pre-slider user interaction flow. Uses `useAppDispatch` only — no local React state for the submission flow.

**Phase transitions:**

| Phase | Trigger | UI shown |
|---|---|---|
| `idle` | Initial | Text input, hint |
| `validating` | Submit | Spinner |
| `corrected` | CORRECTED result | Corrected input, confirm gate |
| `ambiguous` | AMBIGUOUS result | Suggestion list (selection = implicit confirm) |
| `building` | CLEAN or confirmed | Building indicator (terminal; no cancel) |

**Key rules:**

- CLEAN path skips confirmation; dispatches directly to building
- Selecting a suggestion from the ambiguous list is implicit confirmation — no second gate
- `inputHint` clears on first keystroke
- `building` state is terminal within the session; RESET is the only exit

**See also:** `app/components/InputFlow.tsx` | `docs/design/features.md`

---

### U5 — Anchor Menu (AnchorMenu)

**File:** `app/components/AnchorMenu.tsx`  
**Status:** integrated  
**Contract:** provisional

**Props:** `onReturnToAnchor: () => void`

Anchor thumbnail button (bottom-left) opens/closes the menu overlay. Menu has three views:

| View | Contents |
|---|---|
| `actions` | Re-prompt (RESET), Re-frame, Return to anchor, Toggle facts, Sort entries (when available), Framing history link |
| `reframe` | Free-text input for custom framing |
| `history` | List of prior framings (from `framingHistory`); tap to restore |
| `sort` | Default order (CLEAR_SORT) + 3 curated sort options (APPLY_SORT); active option marked |

- Backdrop tap closes menu; `menuView` resets to `'actions'` on close (reducer handles this)
- Re-frame calls `/api/spectrum` with `framing` param, then `SET_SPECTRUM`; framing added to history via `ADD_FRAMING`
- Sort is client-side; no API call. Selecting an option dispatches `APPLY_SORT` and closes the menu. "Default order" dispatches `CLEAR_SORT`. The active sort is indicated in both the sort view and the actions list sub-label.
- `spectrum.activeSort` drives the axis-area indicator in the slider view (to be implemented in U5 spike)
- Menu transition durations: `MENU_OPEN_DURATION`, `DRAWER_SLIDE_DURATION` — see Section 8

**See also:** `app/components/AnchorMenu.tsx` | `docs/design/components.md`

---

### U6 — Star Field Canvas

**File:** `app/components/StarField.tsx`  
**Status:** integrated  
**Contract:** provisional

Vanilla canvas parallax star field. `STAR_COUNT` stars (per-layer array) distributed across `STAR_LAYERS` depth layers. Each layer moves at a different rate relative to scroll delta read from `scrollOffsetRef` (exposed by `useSliderScroll`). Toggled via `ENABLE_STAR_FIELD` constant (currently `true`).

**Key implementation notes:**
- Own RAF loop; reads `scrollOffsetRef.current` each frame and computes `delta = current - prev`
- `star.x -= delta * layerSpeed` — rightward scroll moves stars leftward, matching `translateX(-position)` direction
- Canvas is first child of the stage `<div>` — DOM order places it behind the entry track; no explicit `z-index` (z-index: -1 renders below the parent background fill)
- Canvas sized to `window.innerWidth × window.innerHeight`; stars reinitialize on resize (debounced 150ms)

**See also:** `app/components/StarField.tsx` | `docs/adr/002-animation-loop-modes.md` | `docs/architecture.md` [offset=25, limit=28]

---

## Section 5 — Logical Architecture

### S1 — Constants & Schema

**File:** `app/constants.ts`  
**Status:** integrated

All named constants for the app. No magic numbers in component or hook logic — always import from here. See Section 8 for the full table.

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

## Section 6 — API Routes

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

**Response:** `SpectrumResponse` — see Section 7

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

## Section 7 — Data Types

### Entry (lib/spectrum/types.ts)

```typescript
Entry {
  id: string             // kebab-case, unique within spectrum
  label: string          // display name
  position: number       // 1-based, unique, no gaps within spectrum
  is_anchor: boolean
  search_term: string    // Wikimedia search term; context-aware, load-bearing
  facts: string | null   // one sentence for anchor; null for all others at load time
}
```

### AppEntry (app/state/types.ts)

```typescript
AppEntry extends Entry {
  imageUrl: string | null
  imageState: 'idle' | 'loading' | 'loaded' | 'error'
  factsState: 'idle' | 'loading' | 'loaded'
}
```

### SortOption (lib/spectrum/types.ts)

```typescript
SortOption {
  label: string        // short title shown in the sort view
  description: string  // one sentence explaining the reordering
  entry_order: string[] // entry IDs in the desired sorted sequence
}
```

### SpectrumResponse (lib/spectrum/types.ts)

```typescript
SpectrumResponse {
  system: string
  axis: string
  anchor_position: number       // 1-based; matches entries[n].position for the anchor
  is_extreme: boolean
  thumbnail: string             // emoji or 1–3 chars; anchor thumbnail for menu
  reframe_suggestions: string[] // Claude-generated reframe prompts
  sort_options: SortOption[]
  entries: Entry[]
}
```

### ValidateResult (lib/validate/types.ts)

```typescript
ValidateResult {
  valid: boolean
  corrected_input: string
  suggestions: string[]
}
```

Internal to A1 adapter — the raw Anthropic response uses `status: 'CLEAN' | 'CORRECTED' | 'AMBIGUOUS' | 'GIBBERISH'`; the adapter maps this to the public `ValidateResult` shape.

### FactsEntryInput (lib/facts/types.ts)

```typescript
FactsEntryInput {
  id: string
  label: string
  position: number   // 1-based
}
```

### FactsRequest / FactsResponse (lib/facts/types.ts)

```typescript
FactsRequest {
  entries: FactsEntryInput[]
  system: string
  axis: string
  framing?: string
}

FactsResponse {
  results: Array<{ id: string, facts: string }>
}
```

---

## Section 8 — Configuration Constants

All defined in `app/constants.ts`. This table is kept in sync with the file — the file is authoritative.

| Constant | Value | Description | Confirmed |
|---|---|---|---|
| **Scroll feel** | | | |
| `DRAG_FRICTION` | `0.94` | Velocity decay per frame during momentum | MDS |
| `WHEEL_FRICTION` | `0.86` | Velocity decay per frame during wheel scroll | MDS |
| `SNAP_LERP` | `0.07` | Lerp coefficient for snap-to-center | MDS |
| `CHROME_LERP` | `0.12` | Lerp coefficient for chrome thumb tracking | MDS |
| `VELOCITY_CAP` | `60` | Max velocity magnitude (px/frame) | MDS |
| `DRAG_THRESHOLD` | `8` | Pixels before drag is registered (vs. tap) | MDS |
| **Entry rendering** | | | |
| `ENTRY_WIDTH` | `260` | Entry card width (px) | MDS |
| `ENTRY_STRIDE` | `324` | Center-to-center distance, landscape (px) | MDS |
| `ENTRY_STRIDE_PORTRAIT` | `240` | Center-to-center distance, portrait (px) | MDS |
| `SCALE_FALLOFF` | `0.48` | Scale reduction per unit distance from center | MDS |
| `OPACITY_FALLOFF` | `0.60` | Opacity reduction per unit distance from center | MDS |
| `IMAGE_SCALE_WHEN_FACTS` | `0.65` | Image scale when facts panel is open | MDS |
| `FACTS_TRANSITION_DURATION` | `300` | Facts panel open/close transition (ms) | MDS |
| **Menu transitions** | | | |
| `MENU_OPEN_DURATION` | `200` | Menu overlay open/close animation (ms) | U5 |
| `DRAWER_SLIDE_DURATION` | `150` | Drawer slide between menu views (ms) | U5 |
| `MENU_BACKDROP_OPACITY` | `0.75` | Menu backdrop opacity (0–1) | U5 |
| **Data limits** | | | |
| `PRELOAD_WINDOW` | `3` | Image + facts preload radius around active index | — |
| `FACTS_DEBOUNCE_MS` | `500` | ms of scroll inactivity before facts fetch fires | — |
| `FACTS_BATCH_SIZE` | `3` | Entries per facts API call (active ± 1) | — |
| `MAX_FRAMING_HISTORY` | `5` | Max entries in `framingHistory` | — |
| `ENTRY_COUNT` | `20` | Max / default prompt hint; actual = `entries.length` | — |
| **Star field** | | | |
| `STAR_LAYERS` | `3` | Number of parallax depth layers | U6 |
| `STAR_COUNT` | `[20, 100, 250]` | Stars per layer (foreground → background) | U6 |
| `STAR_LAYER_SPEEDS` | `[1.0, 0.5, 0.2]` | Parallax multiplier per layer | U6 |
| `STAR_RADII` | `[1.5, 1.2, 0.8]` | Star radius px per layer | U6 |
| `STAR_OPACITIES` | `[0.6, 0.4, 0.3]` | Star opacity per layer | U6 |
| **Feature flags** | | | |
| `ENABLE_STAR_FIELD` | `true` | Enables U6 star field canvas | U6 |

---

## Section 9 — Key Invariants

Rules the codebase enforces as of current state. Each links to its ADR where one exists.

1. **Entry count is dynamic.** Always `entries.length`. Never reference `ENTRY_COUNT` as the expected output count. Components that hardcode `ENTRY_COUNT` as a length assumption are bugs. — ADR-007

2. **Scroll position lives in `useRef`.** `useSliderScroll` writes position to a ref every animation frame; no React state is updated during scroll. Snap resolution promotes the new index to `ui.activeIndex` via `SET_ACTIVE_INDEX`. — ADR-003

3. **All scroll inputs feed through the animation loop.** Pointer drag, wheel, chrome drag, and programmatic `snapTo` all set velocity or target index; none write scroll position directly. The RAF loop is the only writer. — ADR-002

4. **Chrome position is derived, not stored.** `SliderChrome` thumb position is calculated from `currentIndex` and applied by the animation loop. No separate chrome position state exists. — ADR-008

5. **Chrome drag is coupled.** The chrome thumb moves with the user's finger in real time; snap resolves on pointer release using the same momentum + snap mechanics as the main scroll. — ADR-009

6. **Facts are framing-aware.** Facts are written through the active framing lens. Cache key = `entryId:framingId`. Applying a new framing invalidates all cached facts. — ADR-006

7. **User input is never interpolated into system prompts.** All three API routes place user-supplied content exclusively in the user turn. Input length capped at 200 chars at route boundary before forwarding to Claude. API responses are validated against Zod schemas before hydration into state. — ADR-012

8. **Two-tier axis principle.** The default axis orients (natural, grounding, expected). Reframe suggestions and user-supplied framings should be surprising — creative, lateral, or contrarian — not incremental variations of the default. — ADR-005

9. **All limits are named constants.** No magic numbers in component or hook logic. Any scroll feel value, entry rendering parameter, or timing constant not defined in `app/constants.ts` is a gap.

10. **Sort is client-side and non-destructive.** `APPLY_SORT` reorders the `entries` array but never mutates `entry.position`. The position field always reflects the original axis position and is the restore key for `CLEAR_SORT`. — ADR-013

---

## Section 10 — Development Status

### Phase matrix

| Phase | Steps | Work | Status |
|---|---|---|---|
| Phase 0 — Foundation | 1–3 | Scaffolding, constants, state design | complete |
| Phase 1 — MDS Components | 4–7 | U1, U2, U3, assembly | complete |
| Phase 2 — Feature Layer | 8–9 | U4, U5 | complete |
| Phase 3 — API Integration | 10–13 | S4, A1–A3, S5, prompt engineering, S3 | complete |
| Phase 4 — Polish | 14–17 | U6 star field, mobile testing, performance audit, demo polish | in progress |
| Phase 5 — Hosting & Caching | 18–20 | Rate limiting, Redis/Upstash cache swap, CACHE_MAX_SIZE review | not started |

Phase 4 pre-build declarations live in `docs/todo/`. Phase 3 ADR-012 was created during Phase 3; S5 was revised; A3+S3 integration verified in dev server.

### Component status matrix

| ID | Name | File(s) | Status | Contract |
|---|---|---|---|---|
| U1 | Scroll Engine | `app/hooks/useSliderScroll.ts` | integrated | provisional |
| U2 | Slider Chrome | `app/components/SliderChrome.tsx` | integrated | provisional |
| U3 | Entry Card | `app/components/EntryCard.tsx` | integrated | provisional |
| U4 | Input Flow | `app/components/InputFlow.tsx` | integrated | provisional |
| U5 | Anchor Menu | `app/components/AnchorMenu.tsx` | integrated | provisional |
| U6 | Star Field Canvas | `app/components/StarField.tsx` | integrated | provisional |
| S1 | Constants & Schema | `app/constants.ts`, `lib/*/types.ts` | integrated | — |
| S2 | State Management | `app/state/` | integrated | provisional |
| S3 | Request Queue | `app/hooks/useFactsQueue.ts` | integrated | provisional |
| S4 | Image Sourcing | `lib/images/fetchEntryImage.ts` | integrated | provisional |
| S5 | Server-side Cache | `lib/spectrum/cache.ts` | integrated | provisional |
| A1 | /api/validate | `app/api/validate/`, `lib/validate/` | integrated | **verified** |
| A2 | /api/spectrum | `app/api/spectrum/`, `lib/spectrum/` | integrated | provisional |
| A3 | /api/facts | `app/api/facts/`, `lib/facts/` | integrated | provisional |

---

## Section 11 — Maintenance Protocol

### What this document covers

Current state only. No history, no rationale, no implementation notes. If it describes something that no longer exists, it is wrong and should be corrected immediately.

### What warrants an update (include in the same PR)

- A component's status changes (e.g., integrated → verified)
- An adapter contract is promoted, reverted, or changed
- An API request or response shape changes
- The AppState shape or any Action type changes
- A constant value changes or a new constant is added to `app/constants.ts`
- A development phase transitions
- The design vision changes in a material way
- A new component (U/S/A) is added to the plan

### What does not warrant an update

- Session notes, spike transcripts, implementation gotchas → `docs/_progress.md`
- Code refactoring that does not change interfaces or observable behavior
- ADR rationale additions
- Debugging work with no spec impact
- Spike-local decisions not promoted to the app
- Artifact feel values → `/.claude/skills/artifact-standards/feel-values.md`

### Protocol

1. **Atomic.** Spec updates are included in the PR that causes the change — never in a standalone catch-up pass.
2. **Targeted.** Update only the affected section(s). No wholesale rewrites.
3. **Version bump.** Update the version at the top of this file:
   - Major: phase transition (e.g., Phase 3 → 4)
   - Minor: component status change or new component added
   - Patch: constant value, contract, or data type update
4. **Trigger check.** Before merging any PR: "Does this change warrant a spec update?" If yes, include it. If no, note it in the PR description.
5. **No accumulation.** Stale sections are corrected at discovery, not deferred.
6. **See also maintenance.** When source files are added, renamed, or removed, update the **See also** line in the relevant section. These links are the navigation bridge from spec to code — stale paths defeat their purpose.

### Referencing this document efficiently

spec.md is auto-loaded in full every session via CLAUDE.md — no grep or file read required to access it.

Each component section ends with a **See also** line. Annotation rules:
- Full-file references: bare path only — `Read` with no parameters loads the complete file (all referenced files are < 2000 lines)
- Windowed reads (limit < total file lines): `[offset=N, limit=M]` with both values — offset may be 1 or greater

The only annotated reference in the current spec is `docs/architecture.md [offset=25, limit=28]` (Design Vision section in U6). If a future reference targets a partial section of a large file, add both offset and limit.

spec-sync keeps See also paths current; it no longer tracks line counts for full-file references.

# Architecture

Core technical architecture for system-slider. Covers design vision, adapter pattern, state management, scroll implementation, configuration constants, and adapter contracts.

Companion to `docs/adr/` (decision rationale), `docs/decisions/implementation-calls.md` (session-level calls), and `docs/architecture/api.md` (API design, JSON schema, image sourcing, loading strategy — consult during A and S3/S4 sessions).

---

## Application Stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| State | Native `useReducer` + `useContext` — see [State Management](#state-management) |
| Styling | Tailwind CSS |
| Animation / scroll | Custom `useSliderScroll` hook — see [Scroll Implementation](#scroll-implementation) |
| Canvas (star field) | Vanilla canvas API |
| AI | Anthropic API via `@anthropic-ai/sdk` — see `docs/architecture/api.md` |
| Images | Wikimedia Commons MVP via `fetchEntryImage` adapter — see [Adapter Pattern](#adapter-pattern) |
| Hosting | Vercel |
| Container | Docker (`node:lts-slim`) |

---

## Design Vision

### Background

Fullscreen dark space aesthetic. A lightweight parallax star field rendered on canvas. Stars exist on `STAR_LAYERS` depth layers moving at subtly different rates, offset by scroll position. The effect should suggest travel through a system, not scrolling a list.

- Max `STAR_COUNT` stars total across all layers
- Parallax implemented as positional offset on scroll delta — not per-frame physics
- Built last in development. Toggled via `ENABLE_STAR_FIELD` constant for debugging.

### Foreground

Each entry is a floating presence in the space — a transparent-background image (or styled fallback) centered on screen. The currently viewed entry is large and prominent. Neighbors are visible but recessed. The experience is spatial traversal, not list scrolling.

### Currently Viewed Entry

- Large, centered, featured; image displayed prominently
- When facts panel opens: image scales down smoothly (CSS transition) to make room for text; returns to full size on scroll
- Facts panel appears after `FACTS_DEBOUNCE_MS` of scroll inactivity; can be toggled independently via menu

### Anchor Entry

- The user's original input concept — does not move or change based on scroll position
- Represented in the corner as a persistent thumbnail; doubles as the menu trigger
- Anchor facts included in the Call 2 response — displayable on first render

---

## Adapter Pattern

Anywhere an external tool could plausibly replace an internal implementation, the internal implementation is wrapped behind an adapter — a named hook or function that defines the interface the app talks to. The app never calls external tools directly.

See also: `docs/adr/001-adapter-pattern.md`

| Internal implementation | Adapter | Plausible swap |
|---|---|---|
| useReducer + useContext | `useAppState` hook | Zustand |
| Custom scroll logic | `useSliderScroll` hook | Framer Motion scroll utilities |
| Wikimedia image lookup | `fetchEntryImage(searchTerm)` | Generative API (fal.ai, Replicate) |
| Next.js `use cache` (Next.js 15) | `cache.get` / `cache.set` interface | Redis, Upstash |

**Discipline:** Adapter interfaces are designed after the native implementation exists and its I/O is understood — not before. The implementation informs the interface.

**Scope:** Apply only where a named external tool exists and the swap is plausible. Do not wrap everything.

---

## State Management

Native `useReducer` + `useContext` as baseline implementation. All components access state exclusively through `useAppState` hook — never `useContext` directly. If native implementation becomes unwieldy, Zustand is a one-session swap behind the adapter boundary.

See also: `docs/adr/004-state-management.md`

**Scroll position** lives in `useRef` — no re-renders on scroll frames. Promoted to state only when snap resolves to a new index. See `docs/adr/003-scroll-position-ref.md`.

**Top-level slices (indicative, not final):**
- `input` — raw input, corrected input, validation state, confirmation state
- `spectrum` — system, axis, entries array, anchor position
- `entries` — per-entry loading states, image URLs, facts content
- `framingHistory` — ordered list of framings (capped at `MAX_FRAMING_HISTORY`)
- `ui` — current entry index, facts visibility, menu state, slider chrome position

**Key invariants:**
- Entry count always derived from `entries.length` — never hardcoded inline
- All limits are named constants — no magic numbers in component logic

---

## Scroll Implementation

Wrapped behind `useSliderScroll` hook. No component imports scroll logic directly. If a library swap is warranted after native implementation exists, it happens in one file.

See also: `docs/adr/002-animation-loop-modes.md`, `docs/adr/003-scroll-position-ref.md`, `docs/adr/008-chrome-position-source.md`, `docs/adr/009-chrome-drag-coupled.md`

- Momentum deceleration + snap-to-center on resolution
- Horizontal on desktop / landscape; vertical on portrait mobile
- Exposes scroll delta for parallax star field offset
- Slider chrome drag obeys same momentum + snap behavior
- Always resolves (snaps) to nearest entry center — active entry is always centered after scroll animation
- Never blocks on data loading

---

## Configuration Constants

All defined in a single constants file. Never inline these values.

| Constant | Default (MVP) | Description |
|---|---|---|
| `ENTRY_COUNT` | 20 | Maximum / default cap; actual count is entries.length from Call 2 |
| `ANCHOR_DEFAULT_POSITION` | `Math.round(entries.length / 2)` | Dynamic midpoint — never a hardcoded number |
| `PRELOAD_WINDOW` | 3 | Image preload radius around current position |
| `FACTS_DEBOUNCE_MS` | 500 | ms after scroll stop before facts batch fetches |
| `FACTS_BATCH_SIZE` | 3 | Entries per facts fetch (settled ± 1) |
| `MAX_FRAMING_HISTORY` | 5 | Max stored framing history entries |
| `SORT_OPTIONS_COUNT` | 3 | Number of axis sort options Claude generates per spectrum |
| `STAR_COUNT` | 150 | Max canvas stars across all layers |
| `STAR_LAYERS` | 3 | Parallax depth layers |
| `ENABLE_STAR_FIELD` | true | Toggle for debugging |
| `MAX_TOKENS_SPECTRUM` | TBD | Profile during prompt engineering; est. 5000–6000 |
| `CACHE_MAX_SIZE` | 100 | Max cache entries for Redis/Upstash tier; baseline uses Next.js `use cache` — in-memory process-local cache is not valid on Vercel serverless |

> All TBD values require measurement during prompt engineering. Do not set production values before profiling.

---

## Adapter Contracts

Verified adapter contracts are promoted here from `docs/_progress.md` session notes once a component reaches `verified` status. Provisional contracts remain in session notes until promotion. If a contract here changes, the component reverts to `built` and requires full re-verification.

Lifecycle rules, promotion procedure, and reversion discipline are governed by the `contract-lifecycle` skill.

### A1 — Call 1 Pre-flight Validation

**Consumes:** `input: string` — raw user text; max 200 chars enforced at call boundary before forwarding to Claude

**Exposes:** `validateInput(input: string): Promise<{ valid: boolean, corrected_input: string, suggestions: string[] }>`

- `valid` — `true` for any recognizable concept (including misspellings and ambiguous inputs); `false` only for completely unintelligible gibberish
- `corrected_input` — normalized input for CLEAN; corrected spelling for CORRECTED; normalized input for AMBIGUOUS
- `suggestions` — `[]` for CLEAN and CORRECTED; array of 2–4 disambiguation strings for AMBIGUOUS

**Promoted:** 2026-05-04 (spike `a1-call-1` verified, mock simulation; live classification deferred to when API credits are available)

**Provisional → Built → Verified**

- **Provisional:** Drafted at spike close. Lives in `docs/_progress.md` session notes. Subject to revision.
- **Built:** Implementation exists and conforms. Contract still in session notes.
- **Verified:** Tested in integration, contract confirmed stable. Promoted here; user alerted.

---

### Phase 4 Step 18 — Change-State Animations

**Consumes:** `ui.transition: 'idle' | 'sorting' | 'fading-out' | 'skeleton' | 'fading-in'` from S2 reducer; `entries[]` order from `spectrum`; `prefers-reduced-motion` media query.

**Exposes:**
- `useFlipAnimation({ trackRef, entries, transition, dispatch })` — `useLayoutEffect` pair: Effect 1 (dep: `transition`) snapshots pre-sort rects and arms `readyToPlayRef`; Effect 2 (dep: `entries`) executes FLIP play when entries change and `readyToPlayRef` is armed. Settles on `transitionend('--flip-dx')` for moving cards (`abs(dx) > 0.5`) or `setTimeout(SHUFFLE_DURATION + 200)` backstop.
- `SkeletonCard` — static placeholder, same outer geometry as `EntryCard`, key prefix `sk-${i}`.
- CSS-variable composition surfaces — disjoint write ownership per ADR-015:
  - `--flip-dx` (`@property`-registered `<length>`, FLIP-only write, transitions via `.flip-active` class)
  - `--proximity-scale` (RAF-only write, `useSliderScroll.writeTransform`, inline custom property)
  - `--proximity-opacity` (RAF-only write, same)
  - Track-level CSS `opacity` (orchestrator write via `[data-transition]` attribute selector)
- `SET_TRANSITION` action — single-field reducer update; must not be batched with `APPLY_SORT`/`SET_SPECTRUM`.

**Write surface rules (load-bearing, violation regresses to prior failure mode):**
- The RAF (`useSliderScroll`) must not write `el.style.transform` or `el.style.opacity` directly — write `--proximity-scale`/`--proximity-opacity` custom properties only.
- `useFlipAnimation` must not write `el.style.transform` directly — write `--flip-dx` custom property only.
- `@property --flip-dx` registration in CSS must not be removed — it is the mechanism that allows `--flip-dx` to transition independently of per-frame RAF writes to `--proximity-scale`.
- `SET_TRANSITION` must not be dispatched inside the `APPLY_SORT` or `SET_SPECTRUM` reducer cases — orchestration lives in calling components.

**Promoted:** 2026-05-12 (integration Phase B complete; browser-verified: sort FLIP, reframe cross-fade, initial-load skeleton, reduced-motion path).

---

## Integration Debugging

Governed by the `contract-lifecycle` skill — refer to it for the full tracing, re-entry, pre-port checklist, and recording protocol.

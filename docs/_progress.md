# system-slider — Development Progress

*Living document. Updated at the close of any session that produces decisions, completed spikes, or resolved blockers. Keep entries brief.*

**Statuses:** `not started` · `in design` · `spike complete` · `built` · `integrated` · `verified`

> **Note on `[DD]` tags below:** Headers and rows tagged `[DD]` or `[DD Session N]` mark entries that originated under the Directed Delegation protocol (deprecated 2026-05-12). Tags are preserved as historical record. Current sessions are governed by the `spec-interview` and `decision-log` skills — see `docs/methodology.md` "Lineage" section.

---

## Minimum Demonstrable Slice (MDS)

The first real build target. Everything else is an enhancement layer on top of this.

**Scope:**
- 5 hardcoded entries from the Bicycle example JSON, conforming to spec schema
- Horizontal scroll on desktop, vertical on portrait mobile
- Momentum deceleration and snap-to-center on scroll resolution
- Scale-by-proximity: active entry large, neighbors visibly recessed
- Entry labels visible
- Slider chrome present and bidirectionally synced to scroll position
- Scroll bounds correct — no hard cutoff before first or last entry

**Explicitly excluded from MDS:** images, menu, API calls, star field, full entry count

**Exit condition:** A person can scroll through all entries with natural momentum, watch them snap to center, observe scale-by-proximity, drag the slider chrome to jump between entries, and open the facts panel on the active card. It feels like the app.

**Status:** `spike complete`

**Session notes:** All U1+U2+U3 features assembled and verified in integration. Unified pointer handling ported from U1 re-entry — drag starts on any element including entry cards; `onPointerDown` no-op; tap vs drag distinguished by 8px threshold. Tap routing: active card → `toggleFacts()`; non-active card → navigate + `closeFacts()`; between-card tap → navigate to spatially nearest card (inverted render transform). Wheel: one tick = one card step, rapid ticks chain lerps. Facts gate fix from U3 re-entry: `S.mode === 'idle'` check removed, facts open on active-card tap regardless of animation state. All feel values confirmed unchanged from component spikes. No new adapter contracts introduced.

---

## Vertical Slice Protocol

Every spike session follows this shape:

1. **Defined input** — hardcoded, stable, not dependent on anything else being built
2. **Isolated scope** — one mechanism only, no app scaffolding around it
3. **Clear exit condition** — a specific observable behavior that means the spike is done
4. **Documented outcome** — one or two sentences: what was decided, what the I/O looks like, any surprises
5. **Integration note** — what this spike expects from and exposes to adjacent components

**Feel-dependent spikes** include a scoped tuning panel. The panel lives as a standalone module at `artifacts/tuning-panel/` (`panel.css`, `panel.js`). New spikes load it via `<link>`/`<script>` tags and declare their feel values with `TuningPanel.register({ id, label, current, controls: [...] })` at the top level of `spike.js` — the panel builds and mounts its own HTML, replacing the old inline markup pattern. Existing artifacts retain their inline markup and remain valid. The same panel design is available in the running app as a fixed overlay (`app/components/dev/TuningPanel.tsx`, gated by `NEXT_PUBLIC_DEV_TOOLS=true`) backed by `TuningProvider` + `useTuning()`. The panel is organized into scope blocks: a current-spike block (expanded by default, full opacity) and inherited blocks for prior spikes (collapsed, 50% opacity). Structural boundary conditions are tested via fixture controls (array size, anchor position), not feel value rows. See `.claude/skills/artifact-standards/tuning-panel.md` for control types and behavior reference.

---

## UX / UI Components

Components the user sees and touches. Consumers of the logical architecture layer.

---

### U1 — Scroll Engine
The load-bearing piece. Must be stable before any other UI work proceeds.

**Scope:** Position math, bounds, momentum deceleration, snap-to-center calculation, event handling, orientation switching (horizontal ↔ vertical), parallax offset exposure for star field

**Adapter boundary:** Wrap behind `useSliderScroll` hook. No component imports scroll logic directly.

**Hardcoded test input:** 5-entry array with fixed positions

**Exit condition:** 5 cards snap correctly with momentum on desktop and portrait mobile. Bounds don't cut off first or last entry.

**Dependencies:** None — first spike

**Status:** `spike complete`

**Session notes:** Scroll engine spike complete. Animation loop runs in two explicit modes — momentum (velocity-driven deceleration) and lerp (snap resolution) — with all input sources (touch drag, mouse drag, wheel/trackpad) feeding through the loop rather than writing position directly. This resolved two bugs: a chrome drag animation bypass (position written outside the loop) and a wheel/trackpad rubber-band effect (competing writes during lerp). Friction split into two independent values after a single compromise value proved unable to satisfy both input methods. Final tuning: drag friction 0.94, wheel friction 0.86, snap lerp 0.07, velocity cap 60, scale falloff 0.48, opacity falloff 0.60. Orientation switching excluded from spike by design — addressed at integration. Adapter boundary confirmed: `useSliderScroll` hook exposes `{ currentIndex, offset, handlers }`. All consumers go through the hook; no component imports scroll logic directly.

*Re-entry:* Tap input rewritten around unified `navigateToCard(idx)` — any tap (card or between-card, active or inactive, animating or idle) always produces a lerp and never leaves the system in `mode = 'idle'` with `pos` between cards. `onPointerDown` no longer interrupts animation. Between-card taps resolve from click X position (inverts render transform) rather than `Math.round(S.pos)`, which was always the current card in idle state. Wheel input: one tick = one targetIndex step; rapid ticks chain lerps. Drag threshold raised to 8px. No feel value changes.

---

### U2 — Slider Chrome
Draggable track UI. Bidirectionally synced to scroll position.

**Scope:** Track rendering, draggable control point, click-to-jump, snap-obedient behavior, orientation-aware positioning (bottom on desktop, right edge on portrait)

**Adapter boundary:** Consumes `useSliderScroll` only — no direct scroll logic

**Hardcoded test input:** Current index and entry count from U1 testbed

**Exit condition:** Dragging chrome moves scroll position; scrolling moves chrome. Both snap correctly.

**Dependencies:** U1 scroll engine stable

**Status:** `spike complete`

**Session notes:** Spike artifact built and evaluated. Coupled drag behavior confirmed (B — chrome and scroll move together during drag; snap resolves on release). Circular thumb confirmed (artifact standards supersede pre-standards pill decision). Chrome position derived from `currentIndex` at render time — no separate chrome position in state. Chrome lerp applied continuously in the animation loop, not only on snap resolution — thumb smoothly tracks rapid stage scroll without teleporting between index steps. Confirmed feel values: chrome lerp 0.12, drag sensitivity 1.0 (fixed constant — values other than 1.0 produce mismatch between drag distance and thumb position; removed from tuning panel at next artifact generation). Provisional adapter contract: `useSliderScroll` exposes `{ currentIndex, offset, handlers }`; chrome consumes `currentIndex` (state, drives re-render) and `handlers` for chrome drag events. Orientation switching excluded from spike by design — addressed at integration. Omission: pre-build declaration skipped — spike predated the Spike Session Gates protocol; values logged retroactively. Significant artifact and protocol work completed this session — see `.claude/skills/artifact-standards/` and `docs/decisions/implementation-calls.md` for full record.

*Migration note:* Original spike was evaluated in Claude.ai and no artifact file was produced at the time. `artifacts/u2-slider-chrome/` was reconstructed after U1–U3 and MDS were complete, using confirmed feel values from `feel-values.md` and the current unified pointer handling pattern. Generated out of sequence by necessity; the artifact reflects current implementation standards, not the state of the codebase at original spike time.

---

### U3 — Entry Rendering
Visual presentation of a single entry.

**Scope:** Image display, label, scale-by-proximity effect (active entry large, neighbors recessed), facts panel open/close, image-scales-down transition when facts open, loading placeholders

**Hardcoded test input:** Single entry object from Bicycle example JSON

**Exit condition:** Active entry renders large and centered. Neighbors visibly recessed. Facts panel opens/closes with smooth image scale transition.

**Dependencies:** U1 scroll engine (for proximity index), hardcoded example JSON (L1)

**Status:** `spike complete`

**Session notes:** Entry card renders with continuous float proximity (`S.pos - i`) driving live scale and opacity on every animation frame — not only at resolved snap positions. Facts panel opens on active-card tap: image-wrap height collapses (`180px → imageScaleWhenFacts * 180px`) while a simultaneous `transform: scale()` on the image area ensures content scales visually rather than being clipped. Both transforms are required and their numbers align by design (`180 * 0.65 = 117px`). Facts panel closes automatically when scroll moves to a new entry. `isFactsOpen` is external to the card (driven by `S.factsOpen` in the spike; maps to `ui.factsVisibility` slice in the application). Loading and error states togglable via fixture controls. Pre-build declaration skipped — spike predated the Spike Session Gates protocol; values logged retroactively. Confirmed feel values: `imageScaleWhenFacts` 0.65, `factsTransitionDuration` 300ms. Provisional adapter contract: entry card consumes `{ distanceFromCenter: float, isActive: boolean, isFactsOpen: boolean, imageState: 'loaded'|'loading'|'error', entry: { label, emoji, facts } }`; no output exposed.

---

### U4 — Input & Confirmation Flow
The intake screen. Fully isolated from spectrum view.

**Scope:** Text input field, Call 1 validation trigger, clean pass (direct to build), silent correction handling with user confirmation gate, ambiguity UI (1–2 guesses), direct-to-build on resolution

**Hardcoded test input:** Pre-set strings covering clean input, misspelling, and ambiguous input cases

**Exit condition:** All three paths reachable via fixture selector; each produces the correct UI state; ambiguous path requires selection before building is reachable; building state has no cancel affordance; Call 2 never fires in spike.

**Dependencies:** A1 Call 1 API route (or mocked response for UI spike)

**Status:** `spike complete`

**Session notes:** Three-path input flow spike complete. Clean path: validation success goes directly to building — no confirmation screen. Corrected path: "did you mean X?" gate requires explicit user acceptance before building; rejection returns to input with interpretability hint. Ambiguous path: suggestion selection goes directly to building — selection is the confirmation, no redundant step added. Building state is terminal with no cancel CTA — cancelling after build commit wastes compute. Fixture B strategy: mock case selector (clean / corrected / ambiguous) drives Call 1 response regardless of typed input. Language-quality logic (spell correction, search disambiguation) noted as a future requirement; approximated by fixture for spike purposes. Provisional adapter contract: receives user-typed string; resolves to `{ resolvedLabel: string, path: 'clean'|'corrected'|'ambiguous' }`; building state entry triggers Call 2.

---

### U5 — Menu & Anchor Thumbnail
Thumbnail trigger, menu overlay, and all menu actions.

**Scope:** Fixed-corner anchor thumbnail, menu open/close, all 5 menu actions (re-prompt, re-frame, return to anchor, show/hide facts, reset), re-frame sub-flow, framing history drawer (capped at `MAX_FRAMING_HISTORY`)

**Hardcoded test input:** Static anchor thumbnail value (`🚲`), hardcoded framing history entries

**Exit condition:** All menu actions fire and produce correct state changes. Framing history navigable. Return to anchor scrolls correctly.

**Dependencies:** U1 scroll engine (return to anchor), S2 state management (menu state, framing history)

**Status:** `spike complete`

**Session notes:** All five menu actions verified: re-prompt flashes a confirmation pill and closes; re-frame switches to an inline sub-view with a text input and a submit-disabled-until-typed gate, then shows a "building..." state on submit; return-to-anchor calls `navigateToCard(S.anchorIndex)` and closes; show/hide facts toggles `S.factsVisible` and updates the action label in place; reset navigates to anchor, hides facts, and flashes a pill. Framing history is a horizontal drawer — `menu-track` slides via `transform` on `history-open` class; back button slides back to the action list. Menu open/close transitions (opacity + transform) are JS-owned: durations read from `feel.menuOpenDuration` and applied at runtime so tuning panel adjustments take effect immediately without a reload. Backdrop opacity likewise applied from `feel.menuBackdropOpacity`. All feel values confirmed: menu open duration 200ms, menu backdrop opacity 0.75, drawer slide duration 150ms. Menu view state (`actions` | `reframe` | `history`) tracked in `S.menuView`; reset to `actions` after close completes (delayed `menuOpenDuration + 50ms` to avoid visible state flash during close animation). Provisional adapter contract: anchor thumbnail reads `anchorIndex` from S2 state; "return to anchor" dispatches a scroll-navigate action via `useSliderScroll`; re-frame submission triggers Call 1 re-entry with the new framing string; show/hide facts dispatches to `ui.factsVisibility`; reset dispatches a combined anchor-navigate + facts-hide action.

*Phase 4 Step 14 — Sort view:* Sort options are now presented in a dedicated menu view. Default order row (disabled when no sort active) resets to axis order via `CLEAR_SORT`. Three curated sort options (from `spectrum.sortOptions`) each dispatch `APPLY_SORT` with the selected `SortOption`. Active sort is indicated by a checkmark ✓ in the sort view and a sub-label in the actions list. Menu closes on both `APPLY_SORT` and `CLEAR_SORT` per spec. Entry track reorders via `entry_order` array per ADR-013 — no animation, just DOM reorder. Axis-area slot displays `↕ [SORT_LABEL]` in text-secondary while sort active; reverts to axis text in text-tertiary on clear. Menu view state expanded to `'actions' | 'reframe' | 'history' | 'sort'`. No new feel values (no tuning panel required). See `artifacts/u5-sort-view/pre-build.md` for spike details and boundary conditions.

---

### U6 — Star Field Canvas
Parallax background. Provides travel-through-space effect behind entry slider.

**Scope:** Canvas star rendering, `STAR_LAYERS` depth layers, parallax offset driven by scroll delta, `ENABLE_STAR_FIELD` toggle

**Hardcoded test input:** Simulated scroll delta values

**Exit condition:** Stars move at subtly different rates by layer. Effect suggests travel, not scrolling. Cleanly disabled via constant.

**Dependencies:** U1 scroll engine (scroll delta exposure)

**Status:** `spike complete`

**Session notes:** Vanilla canvas star field implemented with three depth layers (foreground → background densities: 20, 100, 250 stars). Each layer moves at a distinct parallax rate (`[1.0, 0.5, 0.2]`) relative to scroll delta. RAF loop reads `scrollOffsetRef` (exposed from `useSliderScroll` at U1 integration) each frame and updates star positions via `star.x -= delta * layerSpeed`. Canvas positioned as first child of stage `<div>` via DOM order — no explicit z-index; renders behind entry track naturally. Performance optimization: one `ctx.fill()` per layer (batched), not per star. Canvas resizes on window resize (debounced 150ms) and reinitializes star positions. Confirmed feel values: `STAR_LAYERS` 3, `STAR_COUNT` [20, 100, 250], `STAR_LAYER_SPEEDS` [1.0, 0.5, 0.2], `STAR_RADII` [1.5, 1.2, 0.8], `STAR_OPACITIES` [0.6, 0.4, 0.3]. Toggle via `ENABLE_STAR_FIELD` constant (default `true`). Spike artifact complete with tuning panel and simulated scroll deltas; all four exit conditions verified. Integration: `app/components/StarField.tsx` imported and mounted in `SliderView.tsx`; `scrollOffsetRef` exposed from `useSliderScroll` and passed to StarField. No new adapter contracts — consumes existing scroll ref interface.

---

### Phase 4 Step 16 — Mobile Testing Pass (Portrait Orientation)
**Status:** `in progress`

**Session notes (2026-05-12):** Portrait orientation support added to all core components. `useSliderScroll` detects viewport aspect ratio and exposes `portrait` flag; components adapt layout and scroll axis accordingly. `SliderChrome` positions vertically (right edge, center-aligned) on portrait; track/thumb dimensions and positioning swapped for vertical scrolling. `SliderView` computes portrait-specific entry dimensions (`ENTRY_HEIGHT_PORTRAIT`, `ENTRY_STRIDE_PORTRAIT`) and applies vertical centering. Scroll translateX/translateY axis selection handled via calculated scroll transform. Facts visibility refactored from manual toggle to derived state: `scrollIdle && transition === 'idle'` gates facts panel on settled scroll state, eliminating tap-based toggle. This change aligns with mobile UX where scroll settling indicates intent to read. PR #76 awaiting browser validation on real devices and landscape-to-portrait rotation behavior. Follow-up: test scroll momentum, chrome drag, and entry card interactions on iOS and Android mid-range devices before progressing to Step 17.

**Session notes (2026-05-13):** Actual device testing (iOS Safari) surfaced a React hydration failure: all button click handlers unresponsive while native input behavior (focus, keyboard) still worked. Root cause: the initial Eruda setup used a client component (`ErudaConsole.tsx`) with a CDN-backed Next.js `Script` + `onLoad` callback; when the CDN was unreachable on the local network the Script component destabilized hydration, preventing React's event delegation from initialising. Fix: replaced client component with server-rendered `beforeInteractive` `<Script>` tags in `layout.tsx`, loading from a locally-installed copy (`public/eruda.js`, gitignored) — eruda now initialises before React, so any hydration error is captured in the console. Defensive iOS touch fix applied globally: `touch-action: manipulation; -webkit-tap-highlight-color: transparent` on all `<button>` elements in `globals.css`. Dev server port locked explicitly to 3000 in `scripts/dev.mjs` via `-p 3000` (was silently auto-incrementing to 3001 when port was occupied). Windows portproxy for port 3000 required — firewall rule exists via GUI; portproxy command needed (see `docs/dev-server-network-access.md §6`). App functional on device. Scroll momentum, chrome drag, and card interaction validation still needed before Step 17.

---

### Phase 4 Step 18 — Change-State Animations
Three change-state animations (sort FLIP shuffle, reframe cross-fade, initial-load skeleton fade-in) coexisting with the per-frame proximity RAF in `useSliderScroll`.

**Scope:** FLIP-only sort shuffle (staggered, z-variance), reframe cross-fade with skeleton intermediate, initial-load skeleton→fade-in, reduced-motion path, CSS-variable composition with `@property`-registered `--flip-dx`. Excludes app integration (Phase B), animation library deps, mid-shuffle interrupt handling beyond pointer-events block.

**Hardcoded test input:** 15-entry fixture pool (shared/fixture.js), simulated proximity RAF anchored to user-controlled scroll position.

**Exit condition:** (1) FLIP shuffles smooth + staggered + no jitter; (2) skeleton appears within one frame of fade-out transitionend; (3) reduced-motion collapses durations + skips shuffle; (4) proximity scale/opacity active during shuffle; (5) `transitionend`-driven orchestration (defensive setTimeout backstop only).

**Dependencies:** U1 scroll engine (proximity RAF semantics), U5 anchor menu (sort/reframe origin), shared tuning panel module.

**Status:** `integrated`

**Session notes:** All five exit conditions met (tuning export 2026-05-12). Load-bearing decision: register `--flip-dx` via `@property` so transform interpolation composes with the per-frame RAF writes to `--proximity-scale`/`--proximity-opacity` without collision — see ADR-015. The prior failed integration attempt is attributed to single-`transform`-write contention; CSS-variable composition resolves it. Mid-spike fixes: dx===0 cards never fire `transitionend('--flip-dx')`, so the FLIP listener was restricted to moving cards (plus defensive `setTimeout(maxDur+200)` backstop); skeleton→real handoff switched from RAF chain to `transitionend` chain so the perceived crossfade isn't a flicker; track-level fade uses native CSS `opacity` rather than `--track-opacity` (simpler — track opacity multiplies through children naturally). Mid-spike scope expansion: added minimal scroll engine to evaluate exit condition 4 — pre-build declaration revised per spike-protocol. Confirmed feel values: `SHUFFLE_DURATION` 800ms, `SHUFFLE_STAGGER` 0ms, `SHUFFLE_Z_RANGE` 0, `CROSSFADE_OUT_DURATION` 250ms, `CROSSFADE_IN_DURATION` 350ms, `SKELETON_MIN_DURATION` 1500ms, `REDUCED_MOTION_DURATION` 80ms, `TRANSITION_EASING` `cubic-bezier(0.32, 0.72, 0, 1)`.

*Integration (Phase B) — 2026-05-12:* New files: `app/hooks/useFlipAnimation.ts`, `app/components/SkeletonCard.tsx`. Modified: `app/state/types.ts` (`transition` field on `UIState`, `SET_TRANSITION` action), `app/state/reducer.ts` (SET_TRANSITION case), `app/hooks/useSliderScroll.ts` (proximity writes refactored from inline `transform`/`opacity` to `--proximity-scale`/`--proximity-opacity` custom properties; `refreshProximity` exposed), `app/components/EntryCard.tsx` (scale/opacity now driven by CSS vars via `.entry-card` class; `distanceFromCenter` prop removed; `data-id` added), `app/components/SliderView.tsx` (renderSkeleton local state, initial-load sequence, FLIP wiring), `app/components/AnchorMenu.tsx` (sort + reframe orchestration), `app/components/InputFlow.tsx` (SET_TRANSITION skeleton before SET_APP_PHASE slider), `app/globals.css` (@property --flip-dx, [data-transition] opacity hooks, skeleton-pulse keyframes, reduced-motion overrides). Two integration bugs fixed post-browser-eval: (1) stale proximity after sort (RAF idle after FLIP — refreshProximity() call on sorting→idle); (2) animation lag (will-change on all cards — removed from .entry-card base class). Adapter contract promoted to verified — see `docs/architecture.md`.

---

## Logical Architecture Components

What runs underneath. Defines the interfaces that UI components consume.

---

### S1 — Constants & Schema [DD]
Foundation layer. Define once, reference everywhere.

**Scope:** All named constants in single file; TypeScript interfaces for Call 2 and Call 3 response schemas; hardcoded example JSON responses (Bicycle, Observable Universe, Democracy) conforming fully to schema

**Note on ENTRY_COUNT:** Functions as a default and maximum cap. Actual entry count on any render is `entries.length` from Call 2 response — never assumed to be fixed. All components derive length dynamically from state.

**Exit condition:** 3 fully conforming example JSON responses exist. All constants defined. Schema interfaces exported and importable.

**Dependencies:** None — define first

**Status:** `spike complete`

**Session notes:** Constants file and TypeScript interfaces drafted and reviewed. All constants from spec accounted for. `ANCHOR_DEFAULT_POSITION` excluded as a constant by design — dynamic midpoint, computed as `Math.round(entries.length / 2)`, noted in file as a comment. `LoadingState` union type (`idle | requested | loaded | error`) added to cover the per-entry state machine — present in spec but absent from initial schema draft. `SortOption` body left as stub with graceful fallback required at any handler that consumes it. Three example JSON responses complete and conforming. `_label` dev-only key present in example JSON — strip before any component consumes this data.

---

### S2 — State Management
Global app state. Design before any component work.

**Scope:** State shape design using native `useReducer` + `useContext`; slices for input, spectrum, entries, framingHistory, ui; key invariants enforced

**Adapter boundary:** Wrap behind `useAppState` hook. No component calls `useContext` directly. If Zustand becomes necessary, swap happens in one place.

**Note on scroll position:** Kept in `useRef` (no re-renders on every frame). Promoted to state only when snap resolves to a new index.

**Exit condition:** State shape documented and agreed. Hook interface defined. Ready to wire into components.

**Dependencies:** S1 constants and schema

**Status:** `spike complete`

**Session notes:** Full state shape designed and agreed across all five slices: `input`, `spectrum`, `entries`, `framingHistory`, `ui`. Key outcomes: `surfaceMode` lives in `input` not `ui`; `spectrum.loadingStatus` lives in `spectrum`; `factsCache` is a flat record keyed by `"entryId:framingId"`; `entryStates` is a dictionary keyed by `entry.id`; `framingId` generated via `crypto.randomUUID()`; `FramingEntry` includes `spectrumSnapshot` to enable full spectrum restoration on framing switch; `sliderPosition` removed from `ui` state — lives in `useRef` inside `useSliderScroll`, consistent with scroll position pattern. Hook interface: `const { state, dispatch } = useAppState()` — no component calls `useContext` directly.

---

### S3 — Request Queue
Facts-on-demand loading. Highest-risk implementation detail.

**Scope:** Per-entry state machine (idle → requested → loaded / error), cache-check-before-enqueue, deduplication, priority ordering by proximity to current position, serial processing, reorderability on scroll

**Exit condition:** Rapid scroll through entries triggers batched facts requests in correct priority order. No duplicate requests. Cached entries never re-fetched.

**Dependencies:** S2 state management, A3 Call 3 API route

**Status:** `built`

**Session notes:** Timing feel evaluated via a three-panel observability artifact: scroll control (left), per-entry state panel (center), and live queue + cache inspector (right). Settle bar animates the debounce window in real time. Two-tier queue confirmed: priority queue (settled entry only, fires alone) drains fully before neighbor batch queue begins. Neighbors fire in batches of `FACTS_BATCH_SIZE`. Error taxonomy established: permanent errors (404-like, ~30% of errors) → `failed` state, no retry affordance; transient errors → `error` state, manual retry button re-queues at front of priority queue. Cache deduplication in `isEligible()` checks both `factsCache` and `entryStates` before enqueue — no duplicate requests possible. Queue re-sorts on each scroll step so the closest unloaded neighbor is always next. Confirmed constants: `FACTS_DEBOUNCE_MS` 500ms, `FACTS_BATCH_SIZE` 3, default timeout 8000ms.

*Step 13 integration:* `artifacts/s3-request-queue/spike.js` updated with `USE_REAL_API` flag and `callRealA3()` that calls `POST /api/facts`. Real API path omits per-entry error simulation (errors are HTTP-level, not per-result). Mock path unchanged — error rate and delay sliders still active for feel evaluation.

---

### S4 — Image Sourcing
Wikimedia lookup with abstracted interface.

**Scope:** `fetchEntryImage(searchTerm)` adapter function, Wikimedia Commons API query, first usable result selection, fallback to emoji or styled label

**Adapter boundary:** All image source logic behind single `fetchEntryImage` interface. Swapping to generative API requires changes in one file only.

**Exit condition:** Given a `search_term` string, returns a usable image URL or fallback value. Tested against sample `search_term` values from example JSON.

**Dependencies:** S1 schema (search_term field)

**Status:** `spike complete`

**Session notes:** `fetchEntryImage(searchTerm)` queries Wikimedia Commons using `generator=search` against the File namespace (`gsrnamespace=6`), requests 20 candidates, and sorts by search result index so the first hit wins — not arbitrary API key order. URL validation strips query strings before the extension check (fixes a miss where `.jpg?width=…` was misread as no extension), then filters to jpg/png/webp only to exclude PDFs and SVGs. Display URL prefers the API-provided `thumburl` (480px-wide scaled version) over the full source URL. sessionStorage caching keyed at `s4:img:{searchTerm}`; null results cached with a `__null__` sentinel to avoid re-fetching known misses; network errors not cached. Returns `{ url: string|null, fromCache: boolean }`. Six test terms span concrete (bicycle), proper-noun (Gossamer Condor), abstract/scientific (observable universe), diagram-type (proton particle physics), civic (voting booth), and low-hit (technocracy governance) — all evaluated in browser, exit condition met. Fallback to emoji or styled label is a rendering concern — adapter responsibility ends at returning null. Provisional adapter contract: consumes `search_term: string` from S1 schema; exposes `fetchEntryImage(searchTerm): Promise<{ url: string|null, fromCache: boolean }>`.

---

### S5 — Server-side Cache
Next.js `use cache` (Next.js 15) as baseline for Call 2 response caching; Redis/Upstash as swap target behind `cache.get` / `cache.set` adapter.

**Scope:** `use cache` directive on Call 2 route handler; cache key derived from concept + framing (normalized); adapter interface (`cache.get` / `cache.set`) wrapping framework cache. `CACHE_MAX_SIZE` cap and LRU eviction are Redis/Upstash-tier concerns — not in scope for the baseline.

**Adapter boundary:** Cache logic behind simple interface. Redis/Upstash swap requires changes in one file only.

**Note:** `CACHE_MAX_SIZE` (currently 100) may be revised or removed once Redis/Upstash tier is designed. Eviction behavior at baseline is platform-managed via Next.js Data Cache — not custom LRU. In-memory process-local cache is explicitly not valid on Vercel serverless.

**Exit condition:** Repeated calls for the same concept+framing return the cached response and confirm no second invocation of the Call 2 handler. Verified at integration with A2.

**Dependencies:** A2 Call 2 API route — S5 cannot be verified in isolation; `use cache` lives on the A2 handler. Per roadmap, S5 builds alongside A2 (Step 11).

**Status:** `built`

**Session notes:** Baseline implementation revised from in-memory LRU to Next.js `use cache` — in-memory process-local cache is not valid on Vercel serverless (per `architecture.md`). `CACHE_MAX_SIZE` and LRU eviction apply to the Redis/Upstash swap tier only. `architecture.md` adapter table already reflected this; `_progress.md` was stale. Spike scope revised and pre-build declaration updated. Spike executed as a Node.js evaluation script (`spike.js`) with a Map-based simulation layer. All five test groups passed: cache hit semantics, independent distinct-concept entries, case/whitespace normalization, absent/empty-string framing equivalence, and distinct-framing separation. Provisional adapter contract: `getCachedSpectrum(concept, framing?)` wraps a mock handler via `cache.get` / `cache.set`; at Step 11, the Map is replaced by the `use cache` directive on the A2 route handler. `normalizeKey` and the get/set interface are the stable swap boundary.

*Step 11 integration:* `use cache` requires Next.js canary; `unstable_cache` from `next/cache` used instead — same semantics, stable Next.js 15. `lib/spectrum/cache.ts` contains `normalizeKey` + `getCachedSpectrum`. `lib/spectrum/generate.ts` wraps `generateSpectrumImpl` in `unstable_cache(['spectrum'], { revalidate: false })`. Verified in dev server: three case/whitespace variants of "Bicycle" → single `[A2]` log entry; "Democracy" → new log entry; framed "Bicycle" → new log entry; repeated framed call → cache hit. All five S5 spike semantics confirmed in Next.js runtime.

---

## AI / API Routes

Server-side only. API key never in client bundle.

---

### A1 — Call 1: Pre-flight Validation
**Scope:** Input normalization, correction, ambiguity detection
**Returns:** `{ valid, corrected_input, suggestions? }`
**Status:** `built`
**Session notes:** Pre-build declaration complete. Implementation done with mock simulation layer (no live API calls). Exit condition checkpoint shows all six test cases passing in mock mode: three classification paths (CLEAN/CORRECTED/AMBIGUOUS), 200-char boundary, 201-char route-level reject, empty string. Live API path implemented and gated behind `USE_LIVE_API=true`. Post-build summary generated and validated by user — all exit conditions met. Adapter contract verified and promoted to `docs/architecture.md`. Ready for A2 integration. Model: `claude-haiku-4-5`.

*Step 11 route verification:* `POST /api/validate` verified in Next.js dev server (mock mode). All five test cases passed: clean path ("Bicycle"), corrected path ("Bisycle" → "Bicycle"), ambiguous path ("Mercury" → 4 suggestions), empty string → HTTP 400, 201-char input → HTTP 400. "bisycle" mock entry added alongside existing "bycicle" entry to cover the pre-build test case. Route status: verified in mock mode; live API path deferred to Step 12.

---

### A2 — Call 2: Spectrum Generation
**Scope:** Full spectrum generation for validated concept + framing; self-validation prompt behavior; anchor facts included; JSON schema compliance
**Model:** claude-sonnet-4-6
**Max tokens:** `MAX_TOKENS_SPECTRUM` (profile before setting)
**Status:** `built`
**Session notes:** `generateSpectrum(concept, framing?)` implemented as a Node.js evaluation script with mock simulation layer (same pattern as A1). Three concept inputs tested (Bicycle, Observable Universe, Democracy) against five exit conditions: schema validation, entry count, anchor invariant, anchor-only facts, is_extreme detection. All passed. Live API path implemented and gated behind `USE_LIVE_API=true`; prompt caching marker on system prompt (Sonnet activates at ≥1024 tokens — system prompt exceeds threshold). Manual shape validator used in spike; Zod is the production replacement at integration. `sort_options` present as opaque array (`[]` in mocks) — shape TBD post-MDS. `MAX_TOKENS_SPECTRUM` set to 6000 (profiling at Step 12). Two-schema separation noted for integration: strict `CallTwoResponseSchema` validates the raw API response at ingestion; loose `Entry` state type allows any entry to have facts after Call 3 runs — point 4's `facts: null` invariant is a response contract check only, not a persistent app-state invariant. Provisional adapter contract: consumes `{ concept: string, framing?: string }`; exposes `generateSpectrum(concept, framing?): Promise<SpectrumResponse>`.

---

### A3 — Call 3: Facts on Demand
**Scope:** Batch facts retrieval for settled entry ± 1; cache check before firing
**Returns:** `{ results: Array<{ id, facts }> }`
**Status:** `built`
**Session notes:** `generateFacts(entries, system, axis, framing?)` implemented as a Node.js evaluation script with mock simulation layer (same pattern as A1/A2). Four test cases passed: full batch (3 entries), single-entry, framing-active, and malformed-response rejection. Boundary checks confirmed: empty batch short-circuits with `{ results: [] }` (no Claude call); over-limit (4+ entries) rejected before any Claude call. `validateShape()` is count-blind — it checks that every returned `id` exists in the input set, but does not require `results.length === entries.length`; count verification lives in the test runner assertions. S3 is responsible for detecting missing entries. Framing goes in the user turn only (never interpolated into the system prompt, per `api.md` security rules). Prompt caching marker on system prompt. Mock responses keyed by comma-joined entry IDs with `:framed` suffix. Model: `claude-haiku-4-5` (same as A1 — one sentence per entry, high-frequency call). Provisional adapter contract: consumes `{ entries: Array<{ id, label, position }>, system, axis, framing? }`; exposes `generateFacts(entries, system, axis, framing?): Promise<{ results: Array<{ id: string, facts: string }> }>` and at integration: `POST /api/facts`.

*Step 13 integration:* `lib/facts/types.ts` (Zod schemas), `lib/facts/generate.ts` (TypeScript port), `app/api/facts/route.ts` (Next.js handler). Verified in dev server mock mode: all five test cases correct (full batch, single-entry, framing-active, empty-batch short-circuit, over-limit 400, invalid body 400). Live API path behind `USE_LIVE_API=true`; Zod replaces manual `validateShape()`. Batch-size enforcement at both function boundary and route boundary.

---

## Prompt Engineering

Parallel workstream. UI built against hardcoded responses first.

| Concern | Status | Notes |
|---|---|---|
| Spectrum quality and coherence | `complete` | all 6 cases pass manual review |
| Self-validation behavior | `complete` | self-validate step in A2 prompt; confirmed across cases |
| Schema compliance consistency | `complete` | automated schema checks pass all 6 cases |
| Context-aware search_term quality | `complete` | heuristic check + manual review passed |
| Wikimedia hit rate for search_terms | `complete` | 87.5% (14/16) — bicycle + democracy runs; 2 genuine misses accepted |
| Token profiling for MAX_TOKENS_SPECTRUM | `complete` | max 612 tokens out; 6000 confirmed with ≥5388 headroom |
| Edge cases (abstract, extreme, absurd) | `complete` | consciousness + paperclip produce valid, interesting spectrums |

**Eval harness:** `artifacts/prompt-eval/eval.mjs` — standalone ESM script. Dry-run: `node artifacts/prompt-eval/eval.mjs`. Live: `USE_LIVE_API=true ANTHROPIC_API_KEY=<key> node artifacts/prompt-eval/eval.mjs`. Supports `SKIP_A1=true` / `SKIP_A2=true`.

**Iteration workflow:** Edit prompt in eval.mjs → run live → review output → repeat → copy winning prompt to production file (`lib/validate/validate.ts` for A1, `lib/spectrum/generate.ts` for A2).

---

## Outstanding Flagged Work

### Resolve before or during first spike

**Scroll library decision** — evaluate during scroll engine spike. Native implementation first; document I/O before considering library swap.

**State shape design** — dedicated Session 2 required before any component work. Design against native useReducer first.

**Prompt engineering (parallel workstream)** — UI built against hardcoded responses first. Key concerns: self-validation, two-tier axis principle, context-aware search terms, anchor facts in Call 2, token profiling for `MAX_TOKENS_SPECTRUM`.

**Request management / state machine** — priority queue design, cache-check-before-enqueue, serial processing, deduplication. Highest-risk implementation detail.

### Design now, build later

**Axis sort feature** — fully specified and deferred to post-MDS. Schema shape for `sort_options` to be designed when scoped.

**Rate limiting on /api/spectrum** — Vercel Edge or Upstash. Required before public production. Planned Phase 5 Step 18.

**Persistent warm cache** — in-memory for MVP; abstract interface already defined for easy swap to Redis / Upstash. Planned Phase 5 Step 19.

**`CACHE_MAX_SIZE` review** — default 100; revisit once Redis/Upstash swap is complete. Planned Phase 5 Step 20.

**Image sourcing evolution** — `fetchEntryImage` adapter defined now. Generative API as future fill-in.

**Facts collapsibility** — "Read more" expansion deferred to post-MVP. Facts field value is stable; only rendering component needs updating when added.

### Watch closely

**Mobile scroll feel** — test on real devices early. iOS and Android differ significantly.

**Star field performance** — test on mid-range Android. `ENABLE_STAR_FIELD` must cleanly disable.

**Token budget** — profile Call 2 usage in early prompt iterations. Monitor for rate limit exposure.

**In-memory cache cold-start** — dies on every Vercel deploy. Expected for demo; document it.

---

## Development Order

See `docs/roadmap.md` for the full phase-by-phase sequence and current position.

---

## Adapter Contracts

*Verified adapter contracts are promoted here from session notes above once a component reaches `verified` status. Provisional contracts remain in session notes until promotion. See `docs/architecture.md` — Adapter Contracts for lifecycle rules.*

*A1 (Call 1 Pre-flight Validation) promoted to `docs/architecture.md` (2026-05-04). All other contracts remain provisional — see session notes above.*

---

## Decisions Log

> **Superseded.** Architectural decisions from this table have been migrated to `docs/adr/` (ADRs 001–011).

*Append-only. Record architectural decisions and the reasoning behind them.*

| Decision | Rationale | Date |
|---|---|---|
| Adapter pattern for scroll, state, image sourcing, cache | Isolates external dependency risk; swap requires changes in one file | — |
| Native useReducer + useContext before Zustand | Keeps dependency count low; Zustand drop-in available if native becomes unwieldy | — |
| Scroll position in useRef, not state | Prevents re-renders on every scroll frame; promoted to state only on snap resolution | — |
| ENTRY_COUNT is cap/default, not fixed output | Claude determines appropriate spectrum length; components derive count from entries.length | — |
| MDS uses 5 entries | 3 too few to feel like traversal; 5 gives full neighbor context and demonstrates scale-by-proximity | — |
| POC treated as throwaway | Always intended as exploratory; product intuition extracted, no technical lessons carried forward | — |
| system string is short noun phrase only | Axis field carries precision; system is the user-facing label. Avoids redundancy and display formatting issues | DD Session 1 |
| Facts are axis- and framing-aware | Facts reflect the active lens, not general trivia. Cache key must be entryId + framingId | DD Session 1 |
| Facts length capped at one sentence (MVP) | Renderable without truncation logic; collapsible "Read more" deferred to post-MVP rendering enhancement | DD Session 1 |
| reframe_suggestions are affordances not constraints | UI must always accept free-text reframe input; Claude suggestions are selectable options only | DD Session 1 |
| Axis sort feature deferred to post-MDS | Touches schema, prompt, and scroll engine; well-specified but blocked until base schema is stress-tested | DD Session 1 |
| Two-tier axis principle | Default axis orients; reframe suggestions surprise. Encoded in Call 2 prompt at A2 stage | DD Session 1 |
| Stale artifact policy | Artifacts are static snapshots; re-engaging a prior spike requires fresh generation from current `.claude/skills/artifact-standards/` values | U2 session |
| Fixture state reset (not full reload) on fixture control change | State reset sufficient for development evaluation; full reload available via Refresh button by choice | U2 session |
| Anchor position tester-controlled, not derived from midpoint | Enables testing of extreme and off-center placements; midpoint was a default convenience, not a requirement | U2 session |

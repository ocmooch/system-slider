# Implementation Calls

Running log of non-obvious implementation-level calls that don't rise to ADR threshold. Append-only. One entry per decision — brief rationale, no full ADR structure.

Architectural decisions live in `docs/adr/`. Feel values live in `.claude/skills/artifact-standards/feel-values.md`.

> **History note:** Entries through 2026-05-12 were appended under the deprecated `directed-delegation` (DD) protocol. The discipline is now governed by the `decision-log` skill — format and routing rules are unchanged, only the session trigger differs (now session-close rather than slice-close). See `docs/methodology.md` "Lineage" section for migration history.

---

## S1 — Constants & Schema

**`_label` in example JSON** — Underscore-prefixed key, not part of the schema. Added for human readability during development. Strip before any component consumes this data.

**`SortOption` body** — Stub in S1. Any handler consuming it must implement graceful fallback. Shape finalized when axis sort is scoped for implementation (post-MDS).

**`LoadingState` union type** — `idle | requested | loaded | error`. Covers the per-entry state machine implied by the spec but absent from the initial schema draft.

**`system` string convention** — Short noun phrase only. No axis language embedded: "Cosmic structures" not "Structures in the cosmos by physical scale." The `axis` field carries the precision; `system` is the user-facing label. Affects A2 prompt engineering.

**Facts length — MVP** — One sentence, axis-aware, conversational register with wonder. Supersedes earlier "3–5 sentences" call. Post-MVP: facts field value does not need to change — only the rendering component updates when collapsibility is added.

**User-supplied reframes must always be possible** — `reframe_suggestions` from Claude are selectable options, not a closed list. The reframe input (U4, U5) must accept free-text entry at all times, even in MVP. A select-only UI pattern here is a bug.

**Example JSON axis choices:**
- Bicycle → "mechanical complexity" over size or speed. Produces the most interesting neighbors (scooter through human-powered aircraft); complexity is legible without explanation.
- Observable Universe → anchor at position 8 of 8, `is_extreme: true`. Nothing meaningfully larger exists to its right; forced extreme placement is the honest call and exercises the `is_extreme` flag as intended.
- Democracy → "participation demanded from individuals." Abstract concepts should use the most intellectually compelling axis, not the most obvious categorical one — this is also the axis that makes reframe suggestions feel like genuine discoveries by contrast.

---

## S2 — State Management

**`surfaceMode` in `input` not `ui`** — Direct function of validation outcome, not a freestanding display toggle. Lives in `input` to keep the intake flow self-contained.

**`spectrum.loadingStatus` in `spectrum`** — Describes whether spectrum data is ready, not a UI display decision. Belongs with the data it describes.

**`entryStates` keyed by `entry.id`** — Dictionary, not array. O(1) access on every read — entry states are checked constantly during scroll (proximity, loading status, image URL). Array `find()` would be O(n) per access.

**`framingId` via `crypto.randomUUID()`** — Native browser API. Single call, collision-proof, no dependencies.

---

## U2 — Slider Chrome

**Drag sensitivity = 1.0 (fixed constant, not a feel value)** — Values other than 1.0 produce mismatch between drag distance and thumb position. Reclassified from feel value to implementation constant; removed from the tuning panel at next artifact generation.

---

## U3 — Entry Rendering

**Image scaling fix: wrap height + image area transform** — The image wrap height animates to collapse layout space (`180px → imageScaleWhenFacts * 180px`). The image area also receives `transform: scale(var(--img-scale))` with `transform-origin: top center` so content visually scales rather than being clipped. Both are required: height collapses the space, transform scales the visual. Numbers align by design (`180 * 0.65 = 117px`).

**`distanceFromCenter` as continuous float** — Entry cards receive a continuous float distance (`S.pos - i`) rather than a discrete integer index. Scale and opacity are computed every animation frame, not only at resolved snap positions. This matches U1's continuous loop approach and allows the proximity effect to feel alive during scroll, not just at rest.

**Facts panel state is external to the card** — `isFactsOpen` is driven by spike state (`S.factsOpen`), not card-internal state. In the application, this maps to the `ui.factsVisibility` slice (confirmed in S2). For the spike, simulated with `S.factsOpen` in spike.js.

**Modular artifact structure** — Spike artifacts now live in `artifacts/{spike-id}/` as three files (`index.html`, `spike.css`, `spike.js`). Shared scaffold (base.css, components.css, tuning-panel.css/.js, fixture.js) lives in `artifacts/shared/` and is imported via `<link>` and `<script>` tags. Served via `npm run dev` (`npx serve . -p 3001`). Motivation: surgical edits at lower token cost; shared files change only when the scaffold changes.

---

## U1 — Scroll Engine (re-entry)

**`navigateToCard` as unified tap handler** — Any tap (card or between-card, active or inactive, animating or idle) calls `navigateToCard(idx)`, which sets `targetIndex`, zeroes velocity, and forces `mode = 'lerp'`. Replaces `onCardTap`, which only acted on the active card and left the system in `mode = 'idle'` on non-active taps.

**`onPointerDown` touches nothing** — No mode or velocity changes on pointer down. The animation loop continues uninterrupted through the full pointer-down/up lifecycle. Drag commitment (threshold exceeded) is the earliest point at which momentum is cancelled; a tap that never commits never interrupts anything.

**Between-card tap never toggles facts** — Between-card taps always navigate; they never call `toggleFacts()`. Only a direct hit on the active card's element triggers the facts toggle. This avoids ambiguity when the active card is the spatially nearest card to the click.

**Between-card tap resolves from click position, not `S.pos`** — In idle state, `S.pos` is exactly at an integer, so `Math.round(S.pos)` always resolves to the current card regardless of where the tap landed. The correct formula inverts the render transform: `posFromClick = S.pos + (S.pointerStartX - vw/2) / CARD_STRIDE`, then `Math.round(posFromClick)` gives the spatially nearest card.

**Low-velocity committed drag preserves `targetIndex`** — On drag release with velocity ≤ 1, `S.targetIndex` is preserved and `mode = 'lerp'` is set directly rather than calling `snapNearest()`. `snapNearest()` re-targets to `Math.round(S.pos)`, which during a mid-animation micro-drag could snap to the previous card instead of the intended destination.

**Drag threshold 8px** — Raised from 4px to reduce false drag commits from shaky taps. Below 8px, pointer-up fires as a tap regardless of movement.

---

## U4 — Input & Confirmation Flow

**Building state is terminal, no cancel CTA** — Once the user resolves their input (clean, confirmed correction, or selected suggestion), the building state has no exit affordance. Cancelling after a build commit wastes compute. Reset available via fixture controls for evaluation purposes only.

**Corrected path gates on explicit user confirmation** — The "did you mean X?" screen requires an affirmative tap before building proceeds. User retains agency over auto-correction; rejection returns to input with an interpretability hint.

**Ambiguous selection is implicit confirmation** — Tapping a suggestion on the ambiguous screen triggers building directly. A downstream "confirm" step would be redundant — the act of choosing is confirmation. Consistent with the clean path's direct-to-build transition.

**Clean path skips any confirmation screen** — Validation success with no correction needed is sufficient signal to proceed. No intermediate "are you sure?" step between validation and building.

**`inputHint` clears on first keystroke** — Hint shown after correction rejection ("phrases must be interpretable to continue") disappears as soon as the user starts typing, avoiding a persistent display that reads as a blocking error state.

**Fixture B strategy: mock case selector overrides typed input** — The fixture selector drives the Call 1 mock response type regardless of input field content. Input field remains editable for flow evaluation; response type is fixture-controlled. Language-quality logic (spell correction, search-engine-style disambiguation) is a future implementation requirement — approximated by fixture for spike purposes.

---

## S4 — Image Sourcing

**Sort candidates by `page.index`, not object key order** — Wikimedia `query.pages` is a keyed object whose iteration order is arbitrary. Each page has an `index` field reflecting its search-result rank. Sorting by ascending index ensures the highest-relevance result wins, not a random entry from the batch.

**Strip query strings before extension validation** — Wikimedia source URLs frequently include suffixes like `?width=480`. Without `url.split('?')[0]`, the extension regex silently skips valid jpg/png/webp files whose path ends before the `?`.

**Prefer `thumburl` over source `url` for display** — The API returns a 480px-wide `thumburl` when `iiurlwidth=480` is set. This avoids loading multi-MB originals. `thumburl` is always present when the parameter is set and the image is renderable.

**Cache null results with `__null__` sentinel** — `sessionStorage.getItem` returns `null` for both missing keys and stored nulls. A sentinel string distinguishes "this term was fetched and returned nothing" from "this term has never been fetched," preventing redundant re-fetches for confirmed misses.

**Do not cache network/HTTP errors** — Only resolved fetches (success or known null) are written to sessionStorage. Transient failures (network drop, 5xx) return `{ url: null, fromCache: false }` without writing, so a retry on next load will re-attempt the request.

**Test term descriptiveness is load-bearing for hit rate** — Spike used multi-word descriptive phrases matching the expected style of Call 2 `search_term` output (e.g., `"classic bicycle side view"` over `"bicycle"`). The adapter is a pass-through — it does not enrich search terms. Hit rate depends on prompt engineering producing good `search_term` values in Call 2 output.

---

## A2 — Call 2: Spectrum Generation

**No Zod in spike — manual shape validator** — Zod not installed in the project; `validateShape()` mirrors what Zod will enforce at integration. Keeps spike self-contained without adding a mid-spike dependency. Zod belongs at integration time alongside the Next.js route handler.

**Two-schema separation for integration** — `CallTwoResponseSchema` (strict, enforces `facts: null` for non-anchors) validates the raw Call 2 API response once at ingestion. `Entry` in app state is typed loosely (`facts: string | null`, no constraint on which entries are populated) — Call 3 writes into state after ingestion, never back through the response validator. Point 4 of the exit condition is a response contract check, not a persistent app-state invariant.

**`sort_options` as opaque array** — SortOption shape is TBD post-MDS. Present in schema as `{ type: 'array' }` and as `[]` in mock responses. Shape to be finalized when axis sort is scoped.

**`MAX_TOKENS_SPECTRUM` set to 6000** — Upper-bound estimate from architecture doc (5000–6000 with anchor facts). Actual token profiling is Step 12 (prompt engineering iteration).

---

## S5 — Server-side Cache

**Interactive confirmation prompt** — Script ends with a `readline` question requiring "y" to confirm the exit condition; exits non-zero on "n". Makes the evaluation explicit and auditable — "y" confirms the run was observed and verified, not just executed without reading output.

**`size` getter on `SpectrumCache`** — Not part of the adapter interface. Added to enable test assertions verifying expected cache entry count per group. Remove at integration.

---

## A3 — Call 3: Facts on Demand

**Mock key format: `comma-joined IDs + ':framed' suffix`** — Deterministic and human-readable. Unrecognized combos return `{ _unsupported: true, reason: "..." }` rather than throwing — the test runner handles this as a `failed` case without crashing the suite, and the message tells you exactly what mock entry to add.

**`validateShape()` is count-blind** — No assertion that `results.length === entries.length`. `output_config.format` JSON schema enforces structure but cannot enforce count equality; count is verified by the test runner assertions (not the runtime validator). Caller (S3) is responsible for detecting missing entries in the response — a missing entry means that ID was not loaded, not that the call failed.

**Mock path bypasses `validateShape()`** — Mocks are authored constants assumed valid. Shape validation defends against Claude returning unexpected structure at runtime, not against mistakes in authored test data.

**`output_config.format` cannot guarantee ID alignment** — JSON schema ensures each result has `id` and `facts` fields, but cannot require that the `id` values match the input set. `validateShape()` enforces this explicitly with an input-set membership check.

---

## A1 — Call 1: Pre-flight Validation

**Mock layer keyed by exact trimmed input with unrecognized-input fallback** — boundary test input (`"Bicycle…"`) hits the fallback path deliberately; any unrecognized string returns `{ valid: true, corrected_input: trimmed, suggestions: [] }`. This is the correct default behavior when no classification mock is defined.

**`USE_LIVE_API` env var guard in single file** — live and mock paths coexist in `spike.js` without forking the file; the guard is a simulation convenience and should be removed when the function is integrated into the A2 route.

**`valid: false` is gibberish-only** — misspellings (`"Bisycle"`) and ambiguous inputs (`"Mercury"`) are `valid: true`; the classification gates only completely unintelligible input. This is a prompt design decision that shapes how A2 and the UI handle early rejection.

**Prompt caching marker present but inactive** — `cache_control: { type: "ephemeral" }` on the system prompt is below Haiku's 4096-token activation threshold; included as the correct pattern for A2 where the system prompt will be large enough to activate.

## U6 — Star Field Canvas

**Canvas z-stacking via DOM order, not z-index** — `z-index: -1` on the canvas renders it below the parent element's own background fill, making stars invisible even when the canvas exists. Canvas is mounted as the first child of the stage `<div>` (position: absolute; inset: 0; no explicit z-index); DOM source order places it behind the entry track centering wrapper, which follows it in the JSX. No z-index required on either element.

**Delta direction: star.x -= delta \* mult** — rightward scroll produces a positive `delta` (position increases). Stars must appear to move leftward during rightward scroll, matching `useSliderScroll`'s `translateX(-position)` convention. Subtraction achieves this. Addition would move stars in the same direction as scroll (wrong).

**Own RAF loop, not nested in U1's loop** — `StarField` runs its own `requestAnimationFrame` loop that reads `scrollOffsetRef.current` each frame. This keeps the canvas draw as a side effect decoupled from U1's scroll state machine. Coupling into U1's tick would require threading a callback through the hook and create a dependency where none is needed.

**Per-layer batched canvas draw** — one `ctx.beginPath()` + `ctx.fill()` per layer (not per star). Use `ctx.moveTo(star.x + r, star.y)` before each `ctx.arc()` to start a subpath without an implicit connecting line. This reduces fill() calls from N (star count) to STAR_LAYERS (3) per frame.

**Density inversion: background denser than foreground** — confirmed feel values are STAR_COUNT = [20, 100, 250] (foreground → background). A sparse foreground with large, fast-moving stars reads as "close objects"; a dense, dim, slow background reads as "distant field." The conventional assumption (more in foreground) produces the wrong depth cue.

**scrollOffsetRef typed as MutableRefObject<number>** — `position` in `useSliderScroll` is initialized `useRef(0)`, which returns `MutableRefObject<number>` (current is never null). Exposing it as `RefObject<number>` would introduce a spurious null check in StarField's tick function. MutableRefObject is the correct type for both the interface field and StarField's prop.

## Phase 7 Step 26 — Tuning Panel Export & Exit Conditions

**Exit conditions as first-class panel feature, not a post-session document** — Exit conditions are defined in code (static `SCOPE_EXIT_CONDITIONS` in `TuningPanel.tsx`, sourced from each spike's `pre-build.md`) and registered into `TuningContext` on mount. The developer evaluates them in the panel using tri-state toggles. This makes the evaluation session-native rather than requiring a separate document at export time.

**Exit conditions in TuningContext, not a separate context** — Exit condition state lives alongside feel values in `TuningContext` / `TuningProvider`. The export needs both slices together; co-location avoids threading two contexts into the export action. Exit conditions reset independently of feel values (separate `RESET_EXIT_CONDITIONS` action).

**Schema sentinel (`"schema": "tuning-export/v1"`) as routing key** — The skill detects the payload by this single field rather than by inference from structure. See ADR-014.

**Auto-suggested status with developer override** — The panel computes a suggested `ExportStatus` from condition state and value drift; the developer can override via dropdown. This reduces friction for the common case while allowing correction when the heuristic is wrong (e.g. values changed but conditions still failing).

**Clipboard primary, disk write secondary** — Clipboard always works; disk write via `/api/dev/tuning-export` is best-effort and fails silently. Session files land in `docs/tuning-sessions/` for longitudinal reference.

**`values.defaults` in the export, not reconstructed by Claude** — The payload carries the default value for every changed key. Claude reads this field as the authoritative before-state rather than inferring from current codebase constants (which may have drifted).

## Phase 4 Step 18 — Change-State Animations

**Tuning session 2026-05-12 — exit-conditions-met (5/5).** Updated: `SHUFFLE_DURATION` 600→800ms, `SHUFFLE_STAGGER` 25→0ms, `SHUFFLE_Z_RANGE` 5→0, `SKELETON_MIN_DURATION` 400→1500ms. Other 4 values unchanged at default. Inherited U1 `scaleFalloff`/`opacityFalloff` were elevated to 0.90 during the session as a local interaction-test variation; **not** propagated to U1 per `tuning-panel.md` doctrine (worth a follow-up evaluation in U1 if standalone falloff at 0.90 still feels right).

**FLIP stagger disabled (0ms)** — Default `25ms` produced a fussy, sequential cascade; simultaneous shuffle with `SHUFFLE_DURATION=800ms` and a single shared easing reads cleaner against the soft-snap character of U1's `SNAP_LERP=0.07`.

**Z-index variance disabled (0)** — With clean translate only (no rotate / no Y-bounce), layering during shuffle was not visible enough to justify the per-card random z-index write. Flat z plays better.

**Skeleton minimum duration 1500ms** — Much longer than the 400ms default. The loading state needs perceptual presence, not just a transition smoother. Pairs with the fact that real-world fetches commonly exceed 400ms and the floor should not be the bottleneck.

**FLIP `transitionend` listener restricted to moving cards** — The CSS-registered `@property --flip-dx` only fires `transitionend` for cards whose value actually changed. Pre-fix code awaited "the last card's transitionend"; if the last card had `dx === 0` (didn't move post-shuffle), the listener never fired and phase stuck in `'sorting'`. Fix: filter cards by `Math.abs(dx) > 0.5` before attaching the listener; settle when all moving cards resolve.

**Defensive `setTimeout(maxDur + 200)` backstop on FLIP completion** — Per integration plan's `Promise.race([transitionend, setTimeout])` risk mitigation. Not a primary orchestration mechanism — `transitionend` is the truth source — but guarantees phase exit if a transition is interrupted (e.g. tab backgrounding, fixture change mid-shuffle).

**Sort during in-flight scroll: force-snap before snapshot** — FLIP requires stable layout for `getBoundingClientRect()`. Mid-scroll or mid-momentum, rects represent intermediate positions, producing incorrect `dx` values. The sort orchestrator force-snaps scroll state to the nearest integer index before snapshot.

**Reframe handoff via `transitionend` chain, not RAF chain** — Initial implementation used two consecutive RAFs between fade-out and fade-in. With ~32ms total between style commits, the visible fade-out was a flicker. Switched to: skeleton fade-out → `transitionend(opacity)` → swap DOM while invisible → `requestAnimationFrame` → `setPhase('fading-in')` → `transitionend(opacity)` → idle. The single RAF survives only to defer the opacity-1 write past the DOM swap; the perceived crossfade is `transitionend`-gated end-to-end.

**`--track-opacity` (per plan) replaced with native CSS `opacity` on track** — Avoids registering a second `@property` for a value that doesn't need to compose with other vars. Track-level CSS opacity multiplies through children naturally. Only `--flip-dx` is registered via `@property` — the minimum surface required for the compound transform composition.

**Mid-spike scope expansion: scroll engine** — Pre-build excluded scroll input; static-anchor proximity reference was insufficient to evaluate exit condition 4 (proximity remains active during shuffle) because the user couldn't observe proximity falloff under motion. Added minimal U1-flavored scroll engine (wheel + drag + momentum + snap + return-to-anchor) and revised pre-build declaration per spike-protocol's mid-spike change rule.

**Tuning panel auto-open on load** — Fixture controls live inside the tuning panel; collapsed-by-default is correct for production-style panels but works against spike evaluation. Auto-open is local to this spike's `DOMContentLoaded` handler.

**Two-effect pattern in `useFlipAnimation` to decouple snapshot from FLIP play** — A single `useLayoutEffect` with `[entries, transition]` deps fires immediately when `transition` first becomes `'sorting'` (before `APPLY_SORT` runs), snapshots identical first/last rects (dx=0 for all cards), and dispatches `idle` prematurely. Fix: Effect 1 (dep: `[transition]`) snapshots pre-sort rects and sets `readyToPlayRef = true`; Effect 2 (dep: `[entries]`) is gated by `readyToPlayRef` and only executes the FLIP play after entries actually changed. The two effects never both fire in the same render because `APPLY_SORT` is dispatched in a subsequent RAF after `SET_TRANSITION sorting`.

**`refreshProximity()` to fix stale proximity values after FLIP settles** — The scroll RAF stops when `mode === 'idle'`. After FLIP settles, `--proximity-scale`/`--proximity-opacity` inline custom properties on DOM elements retain pre-sort values; cards displaced to new index positions by the sort show wrong scale/opacity until the next wheel or drag input restarts the RAF. Fix: `writeTransform` exposed as `refreshProximity()` from `useSliderScroll`; called from SliderView's transition watcher on `sorting → idle`.

**`will-change` removed from `.entry-card` base CSS** — Added during initial integration, caused measurable animation lag: 15–20 cards simultaneously promoted to GPU compositing layers consumed enough GPU memory to produce jank. The original `EntryCard` had no `will-change`. Removed from the base class; per-frame custom property writes via RAF do not require compositing layer promotion and perform equivalently without it.

**`renderSkeleton` local state for timed DOM swap** — Using `transition === 'skeleton'` directly in the render condition swaps skeleton → real entries the moment state changes. When `transition` advances from `'skeleton'` to `'fading-out'`, real entries would render while the track CSS opacity is still mid-transition (not yet 0), causing a visible flash. `renderSkeleton` is a local boolean that persists through the fade-out via `setTimeout(CROSSFADE_OUT_DURATION + 16)` before flipping false, ensuring the DOM swap only happens while the track is invisible.

**Timer-based reframe orchestration instead of `transitionend` (React integration)** — The spike used `track.addEventListener('transitionend', ...)` as the primary mechanism. Wiring a `transitionend` listener to the track element in React requires a ref and imperative attach/detach. Since CSS transition durations are deterministic constants, `setTimeout(CROSSFADE_OUT_DURATION + 16)` as the phase-advance mechanism is equivalent and substantially simpler. This diverges from the spike's `transitionend`-primary discipline but is correct for the React integration context where durations are not user-tunable at runtime.

---

## Phase 4 Step 16 — Mobile Device Testing (2026-05-13)

**`touch-action: manipulation` applied globally to all `button` elements** — iOS Safari defers touch-to-click synthesis by 300 ms while it waits to detect a double-tap zoom gesture. `touch-action: manipulation` opts out of double-tap zoom, enabling immediate click synthesis. `-webkit-tap-highlight-color: transparent` added alongside it to prevent the tap-highlight cycle that can absorb a click on fixed-position buttons. Applied globally in `globals.css` rather than per-component — every button in the app benefits and there is no cost on desktop.

**Eruda loaded via `beforeInteractive` from a local file, not CDN** — A CDN-backed `Script` inside a client component (`onLoad` callback) proved fragile: when the CDN was unreachable on the local dev network, the Script component destabilised React hydration, silently preventing all click handlers from registering. `beforeInteractive` with a locally-copied `public/eruda.js` (gitignored, sourced from node_modules) executes before React's hydration pass and has no network dependency. This is the correct strategy for any dev tool that needs to capture hydration errors in its console.

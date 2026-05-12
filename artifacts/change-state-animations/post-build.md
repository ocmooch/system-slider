# Post-Build Summary — Phase 4 Step 18: Change-State Animations

> Completed 2026-05-12. All 5 exit conditions met in browser; tuning export `status: exit-conditions-met`, `all_passed: true`.

---

## What was built

A standalone HTML/CSS/JS prototype proving that three change-state animations (sort FLIP shuffle, reframe cross-fade, initial-load skeleton→fade-in) coexist with a per-frame proximity RAF writer **without transform collision**. The load-bearing technique is **CSS-variable composition with `@property`-registered `--flip-dx`**: the proximity RAF writes `--proximity-scale` / `--proximity-opacity` every tick, while FLIP writes `--flip-dx` on a registered animatable custom property, so transform interpolation happens at the variable level rather than the computed-transform level. Per-frame RAF writes cannot clobber the FLIP transition, which was the suspected root cause of the prior failed integration attempt.

Mid-spike, two unexpected findings: (a) `transitionend` on `--flip-dx` only fires for cards that actually moved, so the original "wait for last card" pattern stalled when any card stayed put; fix is to listen only on moving cards plus a defensive `setTimeout` backstop. (b) Static-anchor proximity reference frame was insufficient to evaluate exit condition 4 — added a minimal U1-style scroll engine (wheel + drag + snap + return-to-anchor) to exercise proximity falloff under motion.

---

## Exit condition

**Met.**

| # | Condition | Status |
|---|---|---|
| 1 | FLIP shuffles play smoothly with stagger; no snap-back; no jitter from proximity RAF | Met |
| 2 | Skeleton cards appear within one frame of fade-out's `transitionend` | Met |
| 3 | Reduced-motion path collapses all durations; no shuffle (cross-fade swap instead) | Met |
| 4 | Proximity scale/opacity remain visibly active during shuffle | Met |
| 5 | Orchestration uses `transitionend`, never `setTimeout` chains (defensive backstop only) | Met |

---

## Implementation calls made

| Decision | Value or choice | Rationale |
|---|---|---|
| FLIP stagger | 0 ms (default `25` rejected) | Tester preferred simultaneous shuffle; with `SHUFFLE_DURATION=800` and clean translate, stagger felt fussy rather than ordered |
| z-index variance during shuffle | 0 (default `±5` rejected) | With clean translate (no rotate / Y-bounce), card layering during shuffle was not visible enough to justify the complexity; flat z plays cleaner |
| Skeleton minimum duration | 1500 ms (default `400` was too brief) | Tester preferred a longer, more deliberate loading state; matches the perceptual weight of the actual fetch on slow networks |
| FLIP `transitionend` listener scope | Moving cards only (`abs(dx) > 0.5`) plus defensive `setTimeout(maxDur + 200)` backstop | Cards with `dx === 0` never fire `transitionend('--flip-dx')`; awaiting "the last card" stalls indefinitely if the last card didn't move |
| Sort during in-flight scroll | Force-snap scroll state before rect snapshot | FLIP requires stable layout for `getBoundingClientRect`; mid-scroll snapshot produces incorrect dx values |
| Reframe fade-out → skeleton swap → fade-in handoff | Single `transitionend` chain (skeleton fades out, swap while invisible, real entries fade in) | Initial implementation used two consecutive RAFs which made the skeleton fade-out invisibly short (~32 ms); `transitionend` produces the full perceived crossfade |
| `--track-opacity` (declared in plan) | Replaced with regular CSS `opacity` on the track element | Avoids `@property` registration for a value that doesn't need to compose with other vars; track-level opacity multiplies naturally through children. `--flip-dx` remains the only registered animatable custom property |
| Inherited U1 `scaleFalloff`/`opacityFalloff` tuned to 0.90 in this spike | Local to spike only — **not** propagated to U1 feel-values | Per `tuning-panel.md` doctrine: inherited changes are intentional affordances for testing interactions, not declarations that the originating spike's values should change. Worth a follow-up evaluation in U1 if this falloff feels right standalone |

All entries above are appended to `docs/decisions/implementation-calls.md`.

---

## Divergences from declaration

| Divergence | Reason |
|---|---|
| Added minimal scroll engine (wheel + drag + momentum + snap + return-to-anchor) | Tester observation: a static fractional-index reference frame is insufficient to evaluate exit condition 4 (proximity remains active during shuffle). Pre-build revised to record this as an in-scope addition |
| `--track-opacity` CSS-variable composition replaced with native CSS `opacity` on the track | Simplification — `--track-opacity` would have required `@property` registration to transition cleanly; regular opacity inherits multiplicatively to children and avoids that complexity |
| Tuning panel auto-opens on load | Tester observation: fixture controls live inside the panel and weren't discoverable when collapsed by default |
| Defensive `setTimeout` allowed as `Promise.race`-style backstop | Per integration plan's risk register — `transitionend not firing (interrupted)` mitigation. Cited explicitly in exit condition 5 framing |

---

## Confirmed feel values

| Value | Confirmed value | Notes |
|---|---|---|
| SHUFFLE_DURATION | 800 ms | Slower than the 600 ms default; gave the shuffle perceptual weight |
| SHUFFLE_STAGGER | 0 ms | Stagger disabled — simultaneous shuffle felt cleaner than the 25 ms default |
| SHUFFLE_Z_RANGE | 0 | Z-variance disabled — clean translate plays better without layering |
| CROSSFADE_OUT_DURATION | 250 ms | Default unchanged |
| CROSSFADE_IN_DURATION | 350 ms | Default unchanged |
| SKELETON_MIN_DURATION | 1500 ms | Much longer than 400 ms default; gives the loading state proper presence |
| REDUCED_MOTION_DURATION | 80 ms | Default unchanged; collapses all transitions to ≤80 ms under reduced-motion |
| TRANSITION_EASING | `cubic-bezier(0.32, 0.72, 0, 1)` | Default unchanged; shared easing across all transitions |

Appended to `.claude/skills/artifact-standards/feel-values.md` as a new "Phase 4 Step 18" block.

---

## Adapter contract

**Status: Provisional**

**Consumes:** `ui.transition: 'idle' | 'sorting' | 'fading-out' | 'skeleton' | 'fading-in'` from S2 reducer; `entries[]` order from `spectrum`; `prefers-reduced-motion` media query.

**Exposes:**
- `useFlipAnimation(entriesOrderKey, transition)` — `useLayoutEffect` gated on `transition === 'sorting'`; snapshots rects on phase entry, applies INVERT after entries change, plays via `requestAnimationFrame`, settles on the last moving card's `transitionend` for `--flip-dx` (or `setTimeout` backstop).
- CSS-variable composition surfaces — the stable write-surface contract between RAF, FLIP, and fade orchestrators:
  - `--flip-dx` (`@property`-registered length, FLIP-only write)
  - `--proximity-scale` (RAF-only write, inline style)
  - `--proximity-opacity` (RAF-only write, inline style)
  - Track-level CSS `opacity` (fade-orchestrator write via `data-phase`)
- `SET_TRANSITION` action — single-field reducer update; orchestration lives in calling components.

Provisional contract — to be promoted to verified after integration phase B and a successful demo run.

---

## What this exposes to adjacent components

- **`useSliderScroll` (U1)** — must be refactored to write `--proximity-scale` / `--proximity-opacity` custom properties instead of shorthand `transform: scale(...)` / `opacity: ...`. This is the single load-bearing line-91 change in the integration plan. The hook's `currentIndex` and `offset` interface is unchanged.
- **`EntryCard` (U3)** — stylesheet consumes `var(--flip-dx, 0px)`, `var(--proximity-scale, 1)`, `var(--proximity-opacity, 1)`. No prop change.
- **`AnchorMenu` (U5)** — gains transition orchestration responsibility for sort (FLIP) and reframe (fade-out → skeleton → fade-in). Calls `closeMenu()` before dispatching `SET_TRANSITION`. Sort buttons disabled while `ui.transition !== 'idle'`.
- **`InputFlow` (U4)** — dispatches `SET_TRANSITION skeleton` before `SET_APP_PHASE 'slider'` so `SliderView` mounts directly into skeleton state.
- **`SliderView`** — renders skeleton cards when `ui.transition === 'skeleton'` using namespaced keys `sk-${i}` (never share keys with real entries). Adds `data-transition={ui.transition}` on the track wrapper.
- **`reducer`** — `SET_TRANSITION` case is a single-field update; **must not** be batched with `APPLY_SORT` / `SET_SPECTRUM`. Coupling data mutation to animation lifecycle in the reducer is the suspected root cause of the prior failed attempt (anti-pattern #6 in the integration plan).

---

## ADR-worthy decisions

- **CSS-variable composition for compound transforms** → `docs/adr/015-css-variable-composition.md`. The load-bearing call: per-frame RAF writes and animation-system writes occupy disjoint CSS custom property surfaces (`--flip-dx` registered via `@property`, `--proximity-*` inline). Reverses the prior failed approach (single `transform` string written by both systems, RAF clobbering animation every 16ms).

No other entries.

---

## Suggested next step

Proceed to integration phase B (task #6): refactor `useSliderScroll` to write proximity custom properties; add `ui.transition` state + `SET_TRANSITION` action; create `useFlipAnimation` hook + `SkeletonCard` component; orchestrate the three contexts in `AnchorMenu` / `InputFlow` / `SliderView`; add 8 new constants to `app/constants.ts` with the confirmed feel values above; add `transitions.css` (or extend `globals.css`) with the `[data-transition]` CSS hooks. Do not skip the `@property --flip-dx` registration — it is the load-bearing line.

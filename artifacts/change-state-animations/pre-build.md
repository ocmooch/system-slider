# Pre-Build Declaration — Phase 4 Step 18: Change-State Animations

## Spike

**Goal:** Prove three change-state animations (sort shuffle, reframe cross-fade, initial load skeleton) coexist with the existing per-frame proximity-RAF without collision, by composing transforms via CSS custom properties on disjoint write surfaces.

**Hardcoded input:** `shared/fixture.js` (15-entry fixture pool, stable ids). Spike runs a simulated proximity RAF that writes `--proximity-scale` / `--proximity-opacity` per card every frame against a fixed fractionalIndex, mimicking `useSliderScroll`'s render loop. Three control buttons (Re-sort, Reframe, Regenerate) trigger the three animation contexts; a Force-Reduced-Motion toggle sets `data-reduced` on `<html>`.

**Exit condition:**
1. FLIP shuffles play smoothly with stagger; no snap-back; no jitter from the proximity RAF.
2. Skeleton cards appear within one frame of fade-out's `transitionend`.
3. Reduced-motion path collapses all durations to `REDUCED_MOTION_DURATION`; no shuffle (cross-fade swap instead).
4. Proximity scale/opacity remain visibly active during shuffle (edge cards smaller than center throughout).
5. Orchestration uses `transitionend`, never `setTimeout` chains.

---

## Dependencies

- [x] U1 Scroll Engine — `spike complete`, proximity RAF semantics fully known
- [x] U5 Anchor Menu — `integrated`, ADR-013 (non-destructive sort) load-bearing
- [x] Tuning panel module — `built`, standalone block API available

---

## Scope

### In scope
- Sort shuffle: FLIP-only translate, staggered, z-index variance, no rotate/Y-bounce
- Reframe: cross-fade out → skeleton cards during async load → cross-fade in
- Initial load: skeleton → fade-in (same machinery as reframe, no fade-out phase)
- Proximity RAF refactored to write `--proximity-scale` / `--proximity-opacity` (composition with FLIP's `--flip-dx`)
- Reduced-motion path (collapsed durations, no shuffle)
- Per-card stagger; one shared easing across all transitions
- `transitionend`-driven orchestration
- **(Added 2026-05-12, mid-spike scope change)** Minimal user-driven scroll input — wheel, pointer drag, snap-to-nearest, return-to-anchor button — so the proximity falloff can be exercised dynamically rather than evaluated against a static reference frame. Intentional hybridization with U1 mechanics to make exit condition 4 fully observable.

### Out of scope
| Excluded | Reason |
|---|---|
| App integration (state, components, hooks) | Phase B — only after spike exit conditions met |
| New animation dependencies (framer-motion, gsap, motion-one) | Anti-pattern per plan; vanilla CSS transitions sufficient |
| Mid-shuffle interrupt handling beyond `pointer-events: none` block | Defensive `Promise.race(transitionend, timeout)` deferred to integration |
| Sort re-trigger debounce UI affordance | Integration concern (button disabling) — spike only proves animation correctness |
| FLIP rotation / Y-bounce / scale-during-shuffle effects | Confirmed in plan: clean translate only |
| Full U1 scroll-engine fidelity (drag friction split, wheel/drag separate, all U1 feel values) | Spike scroll is deliberately minimal — just enough to verify proximity composition under motion |

---

## Key implementation calls

- **CSS-variable composition for proximity vs FLIP** — Proximity RAF writes `--proximity-scale` / `--proximity-opacity`; FLIP writes `--flip-dx`; track writes `--track-opacity`. Card style: `transform: translateX(var(--flip-dx, 0px)) scale(var(--proximity-scale, 1)); opacity: calc(var(--proximity-opacity, 1) * var(--track-opacity, 1));`. Disjoint write surfaces → no collision. This is the load-bearing decision identified in the plan as the difference between "works" and "fights itself every 16 ms."
- **FLIP keyed by stable `data-id`, not React keys** — DOM nodes preserved across reorder via `data-id` attribute on each card. Rect snapshots taken before and after model mutation; `dx = first[id].left - last[id].left`.
- **Skeleton cards use synthetic keys `sk-0…sk-14`** — Never share keys with real entries; forces unmount/mount across phase transitions.
- **`Promise.all([fetch, sleep(SKELETON_MIN_DURATION)])` gates dispatch, not fetch** — Skeleton is guaranteed visible for the min duration even on fast network.
- **One shared easing across all transitions** — `cubic-bezier(0.32, 0.72, 0, 1)`, matches the soft-snap character of `SNAP_LERP=0.07` already present in U1.

---

## Feel values

| Value | Starting point | Notes |
|---|---|---|
| SHUFFLE_DURATION | 600 ms | Per-card transition duration during sort shuffle. Range 200–1200. |
| SHUFFLE_STAGGER | 25 ms | Inter-card delay during shuffle. Range 0–120. |
| SHUFFLE_Z_RANGE | ±5 | Random z-index variance during shuffle for layering. Range 0–20. |
| CROSSFADE_OUT_DURATION | 250 ms | Fade-out duration for reframe. Range 100–600. |
| CROSSFADE_IN_DURATION | 350 ms | Fade-in duration after skeleton swap. Range 100–800. |
| SKELETON_MIN_DURATION | 400 ms | Minimum skeleton visibility window. Range 0–1500. |
| REDUCED_MOTION_DURATION | 80 ms | All collapsed durations under prefers-reduced-motion. Range 0–200. |
| TRANSITION_EASING | cubic-bezier(0.32, 0.72, 0, 1) | One shared easing; matches U1's snap-lerp soft character. |

Tuning panel block structure: current-spike block (these 8 values, expanded) + inherited block for U1 proximity feel (collapsed, reduced opacity) so the proximity RAF in the spike matches integration-target visual behavior.

---

## Boundary conditions to test

| Condition | How to test |
|---|---|
| Minimum array size | Fixture slider → 3 entries; FLIP should still produce visible shuffle |
| Maximum array size | Fixture slider → 15 entries; stagger window observable across full set |
| Anchor at first position | Anchor stepper → 1; sort and reframe should not break edge proximity |
| Anchor at last position | Anchor stepper → N; same — far edge case |
| Trigger sort during another sort | Click Re-sort twice rapidly; second call must be suppressed until first settles |
| Trigger reframe during sort | Verify cross-fade replaces sort cleanly (or is blocked — call to confirm in spike) |
| Reduced-motion active during all 3 triggers | Toggle `data-reduced` and re-run Re-sort, Reframe, Regenerate |

---

## Provisional adapter contract

**Consumes:** The integration target will consume `ui.transition: 'idle' | 'sorting' | 'fading-out' | 'skeleton' | 'fading-in'` from S2, and `entries[]` order from `spectrum`. The spike itself owns its model.

**Exposes:** `useFlipAnimation(entries, transition)` hook (post-spike, integration) — `useLayoutEffect` gated on `transition === 'sorting'`. Snapshots rects on phase entry, applies INVERT after entries change, plays via rAF, resolves on final `transitionend`. CSS-variable write surfaces (`--flip-dx`, `--proximity-scale`, `--proximity-opacity`, `--track-opacity`) are the stable composition contract between RAF, FLIP, and fade orchestrators.

---

## Mid-spike fixes

Recorded against initial artifact evaluation (2026-05-12):

- **Sort phase stuck on `sorting` when any card's `dx === 0`** — Listener required every card's `transitionend(--flip-dx)`. Cards that don't change position never fire one. Fix: only count moving cards (`dx !== 0`); plus a defensive `setTimeout(SHUFFLE_DURATION + total*SHUFFLE_STAGGER + 200)` backstop per the integration plan's `Promise.race` mitigation.
- **Tuning panel not discoverable on load** — Panel starts collapsed and the fixture controls live inside it. Spike now auto-opens the panel after mount.
- **No scroll input** — Added wheel + pointer drag + snap-to-nearest + return-to-anchor button (see Scope addition).

---

## Open questions and risks

- **Reframe-during-sort overlap** — Plan suggests `pointer-events: none` blocks user input during transitions, but two programmatic triggers in rapid succession aren't blocked by that. Spike will reveal whether the FLIP rect snapshot survives an interrupted phase, or whether we need queue/suppress logic at the orchestrator. Resolution path: if interrupt produces visible glitch, add a phase guard in the spike's trigger handlers and re-evaluate.
- **z-index variance applied during shuffle only** — Need to confirm that random ±5 z-index produces enough visual layering without making any single card pop too far forward. Tunable via `SHUFFLE_Z_RANGE`.
- **transitionend reliability across browsers** — Modern Chromium/Firefox/Safari fire it consistently for `transform` and `opacity`. Spike will confirm; integration adds defensive `Promise.race([transitionend, setTimeout(duration + 100)])` if needed.
- **Skeleton geometry must match real card outer dimensions** — Else fade-in visually jumps. Spike's `.card--skeleton` uses identical outer-box CSS to `.card`; will visually verify in browser.

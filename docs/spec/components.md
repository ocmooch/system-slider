> Module of `docs/spec.md`. See `../spec.md` for Overview, Key Invariants, Development Status, and Doc Map.

# Components & Design Vision

This module covers the visual/structural language of the app (Design Vision) and the component-level contracts for U1–U6. For state/types/constants reference, see `data.md`. For adapters and API routes, see `architecture.md`.

---

## Design Vision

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

## Component Contracts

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
| `refreshProximity` | `fn()` | Re-runs per-frame proximity writes once; called post-FLIP settle to unstick stale `--proximity-scale` / `--proximity-opacity` values |

**Key behavior:**

- RAF-based animation loop; writes `transform: translateX()` on the track every frame — no React state during scroll
- Per-frame: sets `--proximity-scale` and `--proximity-opacity` CSS custom properties on each child element of the track, derived from fractional distance from center using `SCALE_FALLOFF` / `OPACITY_FALLOFF` — see ADR-015
- Two explicit modes: `momentum` (velocity-driven deceleration) and `lerp` (snap resolution) — see ADR-002
- All input sources (pointer drag, wheel, chrome drag, programmatic) set velocity or target and return; the loop resolves — see ADR-002
- Tap detection: `!hasDragged && sameEntry` → toggle facts; `!hasDragged && differentEntry` → snap to tapped entry
- Between-card tap resolves from click position relative to current scroll: `posFromClick = S.pos + (pointerStartX - vw/2) / ENTRY_STRIDE`
- Chrome drag: coupled to scroll position; snap resolves on release — see ADR-009
- Chrome position derived from `currentIndex` at render time — no separate state — see ADR-008
- Portrait mode: switches scroll axis to vertical; uses `ENTRY_STRIDE_PORTRAIT`
- Wheel: `deltaX` or `deltaY` depending on portrait flag → stepwise navigation

**Feel values (confirmed MDS):** `DRAG_FRICTION`, `WHEEL_FRICTION`, `SNAP_LERP`, `CHROME_LERP`, `VELOCITY_CAP`, `DRAG_THRESHOLD` — see `data.md` § Constants.

**See also:** `app/hooks/useSliderScroll.ts` | `docs/adr/002-animation-loop-modes.md` | `docs/adr/003-scroll-position-ref.md` | `docs/adr/008-chrome-position-source.md` | `docs/adr/009-chrome-drag-coupled.md` | `docs/adr/015-css-variable-composition.md`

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

**Props:** `entry: AppEntry`, `isActive: boolean`, `factsVisible: boolean`

- Scale and opacity driven by `--proximity-scale` / `--proximity-opacity` CSS custom properties, written per-frame by `useSliderScroll` — not computed from props
- Carries `className="entry-card"` and `data-id={entry.id}`; both required for FLIP animation targeting — see ADR-015
- Image states: `idle` → `loading` (shimmer animation) → `loaded` → `error` (styled fallback)
- When `isActive && factsVisible && entry.facts`: facts panel slides in; image scales to `IMAGE_SCALE_WHEN_FACTS` (CSS transition, `FACTS_TRANSITION_DURATION`)
- Image area uses `transform: scale()` with `transform-origin: top center`; wrap height animates separately

**See also:** `app/components/EntryCard.tsx` | `docs/adr/015-css-variable-composition.md`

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
- Menu transition durations: `MENU_OPEN_DURATION`, `DRAWER_SLIDE_DURATION` — see `data.md` § Constants.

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

### Change-State Animations (SkeletonCard, useFlipAnimation) — Step 18

**Files:** `app/components/SkeletonCard.tsx`, `app/hooks/useFlipAnimation.ts`  
**Status:** integrated  
**Contract:** provisional

Two complementary animation layers orchestrated by `SliderView` via `ui.transition`. All motion composes via CSS custom properties on `.entry-card` so the proximity RAF and each animation system occupy disjoint write surfaces — see ADR-015.

**Skeleton crossfade (initial load):**

`transition` phases: `skeleton` → `fading-out` → `fading-in` → `idle`. On spectrum load, `SliderView` enters `skeleton` and renders `SkeletonCard` placeholders (shimmer overlay, same `entry-card` dimensions as `EntryCard`). After `SKELETON_MIN_DURATION` the sequence begins: `fading-out` transitions track-level CSS `opacity`; after `CROSSFADE_OUT_DURATION + 16ms` the DOM swaps to real `EntryCard`s; a RAF tick defers `fading-in` past the swap; after `CROSSFADE_IN_DURATION + 16ms` transitions to `idle`.

**FLIP sort animation:**

`useFlipAnimation` implements First–Last–Invert–Play on the entry track. On `transition === 'sorting'`, snapshots card rects by `data-id`, waits for entries to reorder in the DOM, inverts positions via `--flip-dx` CSS custom property, then plays to natural layout by writing `--flip-dx: 0px` with class `flip-active`. Settles via `transitionend` count or fallback timer; dispatches `SET_TRANSITION → 'idle'`. Respects `prefers-reduced-motion` (instant settle). `SliderView` calls `refreshProximity()` once `transition` returns to `'idle'` after a sort to correct stale proximity values.

**See also:** `app/components/SkeletonCard.tsx` | `app/hooks/useFlipAnimation.ts` | `app/components/SliderView.tsx` | `docs/adr/015-css-variable-composition.md`

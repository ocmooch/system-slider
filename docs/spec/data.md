> Module of `docs/spec.md`. See `../spec.md` for Overview, Key Invariants, Development Status, and Doc Map.

# State, Data Types, and Constants

This module covers the application state shape, all data types, and the configuration constants table. For component contracts, see `components.md`. For adapters and API routes, see `architecture.md`.

---

## State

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
  transition: 'idle' | 'sorting' | 'fading-out' | 'skeleton' | 'fading-in'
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
| `SET_TRANSITION` | `phase: UIState['transition']` | Sets `ui.transition`; drives the animation state machine in `SliderView` and `useFlipAnimation` |
| `RESET` | — | Returns to `initialState` |

### State invariants

- `entries.length` is the authoritative entry count — never `ENTRY_COUNT` inline
- `ui.activeIndex` is 0-based; `spectrum.anchorPosition` is 1-based
- Scroll position lives in `useRef` inside `useSliderScroll`; promoted to `ui.activeIndex` only on snap
- `framingHistory` is prepend-only, capped; never mutated in place

---

## Data Types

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

## Constants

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
| **Change-state animations** | | | |
| `SHUFFLE_DURATION` | `800` | FLIP sort animation duration (ms) | Step 18 |
| `SHUFFLE_STAGGER` | `0` | Per-card stagger delay in FLIP animation (ms) | Step 18 |
| `SHUFFLE_Z_RANGE` | `0` | Z-axis range for sort animation (reserved) | Step 18 |
| `CROSSFADE_OUT_DURATION` | `250` | Skeleton fade-out duration (ms) | Step 18 |
| `CROSSFADE_IN_DURATION` | `350` | Entry cards fade-in duration (ms) | Step 18 |
| `SKELETON_MIN_DURATION` | `1500` | Minimum skeleton hold before crossfade begins (ms) | Step 18 |
| `REDUCED_MOTION_DURATION` | `80` | Instant-settle duration for `prefers-reduced-motion` (ms) | Step 18 |
| `TRANSITION_EASING` | `'cubic-bezier(0.32, 0.72, 0, 1)'` | FLIP animation easing | Step 18 |
| **Feature flags** | | | |
| `ENABLE_STAR_FIELD` | `true` | Enables U6 star field canvas | U6 |

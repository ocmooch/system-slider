# Architecture

Technical architecture for system-slider. Covers design vision, adapter pattern, API design, state management, scroll implementation, loading strategy, configuration constants, adapter contracts, and integration debugging.

Companion to `docs/adr/` (decision rationale) and `docs/decisions/implementation-calls.md` (session-level implementation calls). When a decision here is backed by an ADR, that ADR is the rationale record — this document carries the implementation detail.

---

## Design Vision

### Background

Fullscreen dark space aesthetic. A lightweight parallax star field rendered on canvas. Stars exist on `STAR_LAYERS` depth layers moving at subtly different rates, offset by scroll position. The effect should suggest travel through a system, not scrolling a list.

- Max `STAR_COUNT` stars total across all layers
- Parallax implemented as positional offset on scroll delta — not per-frame physics
- Built last in development. Toggled via `ENABLE_STAR_FIELD` constant for debugging.
- Future state: higher fidelity. MVP: functional and modern-feeling.

### Foreground

Each entry is a floating presence in the space — a transparent-background image (or styled fallback) centered on screen. The currently viewed entry is large and prominent. Neighbors are visible but recessed. The experience is spatial traversal, not list scrolling.

### Currently Viewed Entry

- Large, centered, featured
- Image displayed prominently
- When facts panel opens: image scales down smoothly (CSS transition) to make room for text
- Image returns to full size on scroll (facts panel closes)
- Facts panel appears after `FACTS_DEBOUNCE_MS` of scroll inactivity
- Facts panel can be toggled show/hide independently via menu

### Anchor Entry

- The user's original input concept
- Distinct from the currently viewed entry — does not move or change based on scroll position
- Represented in the corner as a persistent thumbnail
- Doubles as the menu trigger
- Anchor facts are included in the Call 2 response — displayable on first render

---

## Adapter Pattern

Anywhere an external tool could plausibly replace an internal implementation, the internal implementation is wrapped behind an adapter — a named hook or function that defines the interface the app talks to. The app never calls external tools directly.

See also: `docs/adr/001-adapter-pattern.md`

**Adapter boundaries in this project:**

| Internal implementation | Adapter | Plausible swap |
|---|---|---|
| useReducer + useContext | `useAppState` hook | Zustand |
| Custom scroll logic | `useSliderScroll` hook | Framer Motion scroll utilities |
| Wikimedia image lookup | `fetchEntryImage(searchTerm)` | Generative API (fal.ai, Replicate) |
| In-memory cache | `cache.get` / `cache.set` interface | Redis, Upstash |

**Discipline:** Adapter interfaces are designed after the native implementation exists and its I/O is understood — not before. The implementation informs the interface.

**Scope:** Apply only where a named external tool exists and the swap is plausible. Do not wrap everything.

---

## Image Sourcing

Image sourcing is wrapped behind the `fetchEntryImage` adapter (see Adapter Pattern above).

### MVP

1. Claude returns a context-aware `search_term` per entry
2. Client queries Wikimedia Commons API via `fetchEntryImage(searchTerm)` adapter
3. First usable result displayed
4. Fallback: emoji or styled text label — must look intentional, not broken

### Future state

- Generative API (fal.ai / Replicate) for concepts with no good Wikimedia result
- "Best result" logic: prefer context-appropriate images, not just first result
- Transparent backgrounds for compositing over star field

Swapping Wikimedia for a generative source requires changes in one file only.

---

## API Architecture

### Call 1 — Pre-flight validation

**Purpose:** Input normalization, correction, user confirmation
**Fires:** On every submission
**Returns:**

```typescript
{
  valid: boolean
  corrected_input: string
  suggestions?: string[]   // present if input was ambiguous
}
```

### Call 2 — Full spectrum generation

**Purpose:** Generate the complete spectrum for a validated, confirmed concept
**Fires:** Once per validated concept + framing combination
**Model:** claude-sonnet-4-20250514
**Max tokens:** `MAX_TOKENS_SPECTRUM` (requires profiling — estimated 5000–6000 with anchor facts)
**Made from:** Next.js API route — server-side only, key never in client bundle

**Prompt requirements:**
- **Self-validation:** Before committing, Claude internally evaluates its proposed system: *Is this system meaningful? Does it have genuine peers across the axis? Would a curious person find this interesting and coherent?* If not, regenerate internally before responding.
- **Anchor placement:** Default to `ANCHOR_DEFAULT_POSITION` (`Math.round(entries.length / 2)`). If a concept is genuinely extreme (e.g. "Observable Universe" on a size axis), allow natural placement and set `is_extreme: true`.
- **Spectrum population:** Populate so the anchor has meaningful peers on both sides wherever possible.
- **Two-tier axis principle:** Primary axis should be the most natural, grounding placement. Reframe suggestions should be creative and surprising — axes that recontextualize the concept unexpectedly. See `docs/adr/005-two-tier-axis.md`.
- **Sort options:** Generate `SORT_OPTIONS_COUNT` sort options specific to the anchor/system pair. Each should produce an intellectually interesting reordering, not a generic fallback.
- **Reframe suggestions:** Return a flexible array (no fixed length in schema; MVP expects 2–3). These are affordances — the user may also supply their own framing via free-text input.
- **Image search terms:** Return a context-aware `search_term` per entry — a concrete visual concept Claude selects based on both the entry label *and* the system/axis context.
- **Anchor facts:** Return one-sentence, axis-aware facts for the anchor entry in Call 2. All other entry facts are `null` and loaded on demand via Call 3.
- **Respond only in valid JSON** matching the schema below.

### Call 3 — Facts on demand (batch)

**Purpose:** Retrieve contextual facts for the settled entry and neighbors
**Fires:** After `FACTS_DEBOUNCE_MS` of scroll inactivity
**Batch size:** `FACTS_BATCH_SIZE` entries (settled entry ± 1)
**Receives:** Active framing identifier — facts must be written through the lens of the current framing
**Cache check first:** If all entries in the batch are already cached, skip the call entirely
**Returns:** `{ results: Array<{ id: string, facts: string }> }`
**Caching:** Results stored in app state keyed by `entryId + framingId`; revisiting a cached entry costs no API call

---

## JSON Response Schema

```typescript
// Call 2 response
{
  system: string                  // short noun phrase — no axis language embedded ("Cosmic structures" not "Structures by physical scale")
  axis: string                    // scale dimension (size, time, complexity, etc.) — carries the precision
  anchor_position: number         // 1–entries.length; defaults to Math.round(entries.length / 2)
  is_extreme: boolean             // true if anchor naturally sits near an end
  thumbnail: string               // emoji or 1–3 char abbreviation for anchor display
  reframe_suggestions: string[]   // flexible array; no fixed length; user may also supply free-text
  sort_options: SortOption[]      // Claude-curated reordering options; length governed by SORT_OPTIONS_COUNT
  entries: Entry[]
}

// SortOption (post-MDS — shape TBD when feature is scoped)
{
  label: string                   // shown on sort button
  // ordering key or ranked entry ID list — exact shape to be designed
}

// Entry
{
  id: string                      // stable identifier
  label: string                   // display name
  position: number                // 1–entries.length
  is_anchor: boolean
  search_term: string             // context-aware visual concept for Wikimedia lookup
  facts: string | null            // one sentence, axis-aware; populated for anchor in Call 2; null for all others
}

// Call 3 response
{
  results: Array<{ id: string, facts: string }>
}
```

**Schema stability:** Every consumer (API route, state management, TypeScript interfaces, component props, render logic) must update in sync when schema changes.

**Entry count invariant:** `ENTRY_COUNT` is a default and maximum cap, not a prescribed output length. Claude determines the appropriate number of entries for a given concept and framing. All components derive entry count dynamically from `entries.length` — no component assumes a fixed count, no magic numbers. See `docs/adr/007-entry-count-cap.md`.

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

**Requirements:**
- Momentum deceleration + snap-to-center on resolution
- Horizontal on desktop / landscape; vertical on portrait mobile
- Exposes scroll delta for parallax star field offset
- Slider chrome drag obeys same momentum + snap behavior
- Never blocks on data loading

**Scroll behavior:**
- Momentum-style deceleration (iOS / slot machine feel)
- Always resolves (snaps) to nearest entry center — active entry is always centered after scroll animation
- Snapping applies to both gesture scroll and slider chrome drag
- Scroll input never blocks on data loading

---

## Loading & Performance

### Lazy loading

- Anchor entry + facts load on initial render (from Call 2)
- Other entries lazy load images as user approaches (±`PRELOAD_WINDOW`)
- Facts load via Call 3 after `FACTS_DEBOUNCE_MS` of scroll inactivity, in batches of `FACTS_BATCH_SIZE`
- Images and facts each show placeholder animations while loading

### Request queue and deduplication

- **Cache check first:** Before enqueuing any request, check state cache. If cached, skip.
- **Deduplication:** An entry with an in-flight request never spawns a second
- **Priority queue:** Entries closest to current position get highest priority; entries scrolled past get deprioritized (not cancelled)
- **Serial processing:** Queue processed serially to avoid API rate limit collisions during rapid scroll
- Queue must be reorderable as scroll position changes

### Per-entry loading state machine

```
idle → requested → loaded
              ↘ error
```

---

## Configuration Constants

All defined in a single constants file. Never inline these values.

| Constant | Default (MVP) | Description |
|---|---|---|
| `ENTRY_COUNT` | 20 | Maximum / default cap; actual count is entries.length from Call 2 |
| `ANCHOR_DEFAULT_POSITION` | `Math.round(entries.length / 2)` | Dynamic midpoint — never a hardcoded number |
| `PRELOAD_WINDOW` | 3 | Image preload radius around current position |
| `FACTS_DEBOUNCE_MS` | 800 | ms after scroll stop before facts batch fetches |
| `FACTS_BATCH_SIZE` | 3 | Entries per facts fetch (settled ± 1) |
| `MAX_FRAMING_HISTORY` | 5 | Max stored framing history entries |
| `SORT_OPTIONS_COUNT` | 3 | Number of axis sort options Claude generates per spectrum |
| `STAR_COUNT` | 150 | Max canvas stars across all layers |
| `STAR_LAYERS` | 3 | Parallax depth layers |
| `ENABLE_STAR_FIELD` | true | Toggle for debugging |
| `MAX_TOKENS_SPECTRUM` | TBD | Profile during prompt engineering; est. 5000–6000 |
| `CACHE_MAX_SIZE` | 100 | Max server-side in-memory cache entries |

> All TBD values require measurement during prompt engineering. Do not set production values before profiling.

---

## Adapter Contracts

Verified adapter contracts are promoted here from `docs/_progress.md` session notes once a component reaches `verified` status. Provisional contracts remain in session notes until promotion.

If a contract listed here is changed, the component reverts to `built` status and requires full re-verification before the updated contract is re-promoted.

Lifecycle rules, promotion procedure, and reversion discipline are governed by the `contract-lifecycle` skill. This section is the *destination* for verified contracts — not the playbook for managing them.

*(No verified contracts yet.)*

### Contract Lifecycle

Adapter contracts follow a strict lifecycle tied to component status:

**Provisional → Built → Verified**

- **Provisional:** Contract is drafted during or after spike implementation. Lives in `docs/_progress.md` session notes under the relevant component. Subject to revision as adjacent spikes reveal new requirements.
- **Built:** Component implementation exists and conforms to the contract. Contract is still in session notes.
- **Verified:** Component has been tested in integration and the contract is confirmed stable. Contract auto-promotes to the Adapter Contracts section above. The user is alerted at promotion.

**Contract change on a verified component:** The component reverts to `built` status. Full re-verification is required before the updated contract can be re-promoted. This is a single conservative rule — no judgment calls about whether the change is "minor enough" to skip re-verification.

---

## Integration Debugging Protocol

Governed by the `contract-lifecycle` skill. The protocol below is the reference record; the skill is the operational playbook invoked during active debugging sessions.

When individual spikes are assembled into a working model, bugs may emerge from component interactions that were not visible during isolated spike testing. This protocol defines how to trace such bugs, re-enter a spike for correction, and port fixes back into the integration cleanly.

### Tracing

Start at the adapter boundaries. For each boundary between the affected components, confirm that the adapter's output matches its stated contract. The bug either lives inside a spike (bad output) or in the wiring between spikes (correct output, misused by consumer). Do not begin re-entry until the source is located.

Provisional contracts live in `docs/_progress.md` session notes under the relevant component. Verified contracts live in the Adapter Contracts section above.

### Re-entry

Once the source spike is identified:

1. **Confirm the contract** — establish what the adapter is contracted to output. If the contract is provisional (living in `docs/_progress.md` session notes), confirm its current form before diagnosing further.
2. **Reproduce in isolation** — rebuild the spike artifact with the failing input. Fix the bug in isolation first — do not attempt fixes inside the integrated codebase.
3. **Verify the fix** — confirm the adapter output now matches the contracted behavior. If the fix changes the contract itself, the component reverts to `built` status and requires full re-verification.
4. **Port via checklist** — do not treat porting as mechanical. Apply the pre-port checklist before copying any changes into the integrated codebase.

### Pre-port Checklist

Applied before every port from an isolated spike fix back into the integration:

1. **Scope confirmation** — does the fix touch only the component it was intended to fix? If it leaks into adjacent concerns, stop and reassess.
2. **Residue check** — does the isolated artifact contain any test scaffolding, debug logging, or hardcoded overrides that should not be ported?
3. **Scope creep check** — did the fix introduce any new behavior not covered by the original spike's exit condition? If so, that behavior needs its own spike or explicit sign-off.
4. **Contract verification (before)** — confirm the adapter contract as it exists in the integration before applying changes.
5. **Contract verification (after)** — confirm the adapter contract still holds after the port. If the contract changed, the component reverts to `built` and re-verification is required.

### Recording Re-entry Work

Re-entry fixes are recorded by amending the existing session notes in `docs/_progress.md` under the relevant component — not as a separate entry. The debugging trail (tracing steps, root cause) lives in the conversation history; the session notes reflect the current true state of the component after the fix.

# API Architecture

API design, JSON response schema, image sourcing, and loading strategy for system-slider. Consult during A1, A2, A3, and S3/S4 sessions.

Companion: `docs/architecture.md` (core rules — adapter pattern, state, scroll, constants).

---

## API Calls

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

**Security:**
- Enforce max input length at the API route boundary (200 chars) before forwarding to Claude
- Pass user input in the `user` message turn only — never interpolate raw input into the system prompt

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
- **Two-tier axis principle:** Primary axis should be the most natural, grounding placement. Reframe suggestions should be creative and surprising. See `docs/adr/005-two-tier-axis.md`.
- **Sort options:** Generate `SORT_OPTIONS_COUNT` sort options specific to the anchor/system pair. Each should produce an intellectually interesting reordering, not a generic fallback.
- **Reframe suggestions:** Return a flexible array (no fixed length in schema; MVP expects 2–3). These are affordances — the user may also supply their own framing via free-text input.
- **Image search terms:** Return a context-aware `search_term` per entry — a concrete visual concept Claude selects based on both the entry label *and* the system/axis context.
- **Anchor facts:** Return one-sentence, axis-aware facts for the anchor entry in Call 2. All other entry facts are `null` and loaded on demand via Call 3.
- **Respond only in valid JSON** matching the schema below.

**Security:**
- Rate limiting required before forwarding to Anthropic — options: Vercel Edge rate limiting, Upstash Ratelimit, or IP-keyed sliding window in middleware
- Pass user input in the `user` message turn only — never interpolate raw input into the system prompt
- Validate JSON response against Zod schema before state hydration; reject and surface an error rather than hydrating with malformed output

**Performance (consideration):**
- At an estimated 5000–6000 tokens, synchronous Call 2 blocks loading state for several seconds; streaming API allows progressive spectrum hydration without changing the schema contract

### Call 3 — Facts on demand (batch)

**Purpose:** Retrieve contextual facts for the settled entry and neighbors
**Fires:** After `FACTS_DEBOUNCE_MS` of scroll inactivity
**Batch size:** `FACTS_BATCH_SIZE` entries (settled entry ± 1)
**Receives:** Active framing identifier — facts must be written through the lens of the current framing
**Cache check first:** If all entries in the batch are already cached, skip the call entirely
**Returns:** `{ results: Array<{ id: string, facts: string }> }`
**Validation:** Parse response against Zod schema before merging into state — clean error boundary for partial/malformed responses without crashing the facts panel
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

## Image Sourcing

Image sourcing is wrapped behind the `fetchEntryImage` adapter.

### MVP

1. Claude returns a context-aware `search_term` per entry
2. Client queries Wikimedia Commons API via `fetchEntryImage(searchTerm)` adapter
3. First usable result displayed
4. Fallback: emoji or styled text label — must look intentional, not broken

**Note:** Route `fetchEntryImage` through a Next.js Route Handler rather than calling Wikimedia client-side — normalizes CORS handling and simplifies future adapter swap to generative APIs that require server-side key auth.

### Future state

- Generative API (fal.ai / Replicate) for concepts with no good Wikimedia result
- "Best result" logic: prefer context-appropriate images, not just first result
- Transparent backgrounds for compositing over star field

Swapping Wikimedia for a generative source requires changes in one file only.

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

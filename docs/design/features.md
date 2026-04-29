# Features

Feature specs for system-slider. Covers input flow, re-frame, facts conventions, and axis sort.

---

## Input Handling & Confirmation Flow

Every submission triggers a confirmation step regardless of validation outcome — the user sees a confirmation before Call 2 fires. This makes loading feel intentional.

- **Clean input:** *"Let's build a system around 'Bicycle' — ready?"* + CTA button
- **Ambiguous input:** Clarification UI first, then confirmation after resolution

Both states share the same UI surface with two display modes.

### Pre-flight validation (Call 1)

A lightweight Claude call normalizes and validates input before the confirmation step.

**Case: clear misspelling** (e.g. "bicicle")
- Correct silently; confirmation prompt uses the corrected spelling
- No separate acknowledgment of the correction

**Case: ambiguous or incomprehensible input** (e.g. "asdfjkl")
- Surface clarification UI with 1–2 guesses
- User confirms a guess or re-inputs
- Confirmation prompt follows resolution
- Call 2 does not fire until input is validated and confirmed

---

## Facts — Conventions

- Facts are written through the lens of the active axis and framing — not as general trivia about the entry
- When framing changes, facts must regenerate to reflect the new lens
- **MVP length:** one sentence, conversational register, written with curiosity and wonder
- **Post-MVP:** "Read more" collapsibility — the facts field value does not need to change; only the rendering component needs updating
- **Cache key constraint:** facts must be cached by `entryId + framingId`, not `entryId` alone

See also: `docs/adr/006-facts-framing-aware.md`

---

## Re-frame Feature

Allows the user to reinterpret their concept through a different system lens without changing the anchor concept.

**Behavior:**
- Claude provides a flexible array of alternative framing suggestions in the Call 2 response (MVP: 2–3; schema accommodates any length)
- User can select a suggestion or type their own — free-text input must always be available; Claude's suggestions are affordances, not a closed list
- On re-frame: if the user has navigated away from the anchor, the app returns to `ANCHOR_DEFAULT_POSITION` first, then rebuilds the spectrum around the anchor
- Re-frame triggers a new Call 2 with the same concept and new framing

**Framing history:**
- Navigable history list (not breadcrumbs — framings are lenses, not a linear path)
- Drawer or panel within the menu
- Capped at `MAX_FRAMING_HISTORY` entries
- Each framing stores its full spectrum + cached facts

---

## Axis Sort Feature *(post-MDS)*

Allows the user to reorder the current spectrum along a different sorting dimension without changing the system or entry set. Distinct from reframing: reframe changes the system entirely; axis sort rotates the ordering within it.

**Behavior:**
- A small fixed set of buttons (governed by `SORT_OPTIONS_COUNT`) triggers an animated reorder of the spectrum
- The anchor stays visually centered during and after the sort; neighbors reorganize around it
- If the new sort order places the anchor at or near an end, `is_extreme` updates and scroll bounds adjust — this is expected behavior, not an edge case
- Sort is client-side: position values recalculate from the existing entry array; no new API call, no facts regeneration

**Sort options:**
- Claude-curated, generated during Call 2 alongside the spectrum
- Specific to the anchor/system pair — chosen because they produce intellectually interesting reorderings, not generic or alphabetical fallbacks
- Each option should reveal something about the system that the default axis doesn't
- Quality bar: options should make the user curious about where the anchor lands

**Schema implication:** Call 2 response needs a `sort_options` array. Exact shape to be designed when this feature is scoped for implementation.

See also: `docs/adr/005-two-tier-axis.md` (two-tier principle applies to sort options with the same quality bar as reframe suggestions)

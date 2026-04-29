# Components

Component-level specs for system-slider UI elements.

---

## Anchor Thumbnail

A small persistent element fixed in a corner. Two purposes:
1. Reminds the user what their original concept was
2. Acts as the menu open trigger

**Representation rules:**
- Claude returns a `thumbnail` field in the Call 2 JSON response — a single emoji if one maps naturally, otherwise a 1–3 character abbreviation derived from the concept
- Never a literal copy of the raw user input string
- Examples: "Bicycle" → `🚲`, "The Letter A" → `Aa`, "Observable Universe" → `🌌`
- Must be available immediately on load — not lazy loaded

---

## Menu

Triggered by tapping/clicking the anchor thumbnail.

**Contents:**
- **Re-prompt** — discard current session, enter a new concept
- **Re-frame** — keep anchor concept, regenerate spectrum through a different system lens
- **Return to anchor** — scroll back to `ANCHOR_DEFAULT_POSITION` (dynamic midpoint)
- **Show / hide facts** — toggle the facts panel for all entries
- **Reset / restart** — full app reset (dev utility; hidden behind flag for production)

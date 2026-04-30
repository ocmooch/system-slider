# Implementation Calls

Running log of non-obvious implementation-level calls that don't rise to ADR threshold. Append-only. One entry per decision — brief rationale, no full ADR structure.

Architectural decisions live in `docs/adr/`. Feel values live in `.claude/skills/artifact-standards/feel-values.md`.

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

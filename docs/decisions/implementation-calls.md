# Implementation Calls

Running log of non-obvious implementation-level calls that don't rise to ADR threshold. Append-only. One entry per decision — brief rationale, no full ADR structure.

Architectural decisions live in `docs/adr/`. Feel values live in `.claude/skills/artifact-standards/feel-values.md`.

---

## S1 — Constants & Schema

**`_label` in example JSON** — Underscore-prefixed key, not part of the schema. Added for human readability during development. Strip before any component consumes this data.

**`SortOption` body** — Stub in S1. Any handler consuming it must implement graceful fallback. Shape finalized when axis sort is scoped for implementation (post-MDS).

**`LoadingState` union type** — `idle | requested | loaded | error`. Covers the per-entry state machine implied by the spec but absent from the initial schema draft.

---

## S2 — State Management

**`entryStates` keyed by `entry.id`** — Dictionary, not array. O(1) access on every read — entry states are checked constantly during scroll (proximity, loading status, image URL). Array `find()` would be O(n) per access.

**`framingId` via `crypto.randomUUID()`** — Native browser API. Single call, collision-proof, no dependencies.

---

## U2 — Slider Chrome

**Drag sensitivity = 1.0 (fixed constant, not a feel value)** — Values other than 1.0 produce mismatch between drag distance and thumb position. Reclassified from feel value to implementation constant; removed from the tuning panel at next artifact generation.

# Roadmap

Development sequence for system-slider. Tracks phase progress at the sequence level — component-level statuses, session notes, and adapter contracts live in `docs/_progress.md`.

**Current position:** Phase 3 complete. Phase 4 (polish) in progress — Step 15 (U6 star field), Step 18 (change-state animations) complete. Step 16 (mobile testing) in progress. Steps 17, 19 remaining. Phase 5 (hosting & caching) planned. Phase 6 (image fidelity) and Phase 7 (developer tooling) defined.

---

## Phase 0 — Foundation

| Step | Work | Status |
|---|---|---|
| 1 | Scaffold Next.js + Docker + Vercel link | complete |
| 2 | Constants file and example JSON responses (S1) | complete |
| 3 | State shape design (S2) | complete |

---

## Phase 1 — MDS Components

The minimum demonstrable slice. Exit condition: a person can scroll through all 5 entries with natural momentum, snap to center, observe scale-by-proximity, and drag the slider chrome to jump. It feels like the app.

| Step | Work | Status |
|---|---|---|
| 4 | Scroll engine spike (U1) | spike complete |
| 5 | Slider chrome spike (U2) | spike complete |
| 6 | Entry rendering spike against hardcoded data (U3) | spike complete |
| 7 | MDS assembly and verification | spike complete |

---

## Phase 2 — Feature Layer

| Step | Work | Status |
|---|---|---|
| 8 | Input & confirmation flow (U4) | spike complete |
| 9 | Menu & anchor thumbnail (U5) | spike complete |

---

## Phase 3 — API Integration

| Step | Work | Status |
|---|---|---|
| 10 | Wire up Wikimedia image lookup via fetchEntryImage adapter (S4) | spike complete |
| 11 | Wire up Call 1 and Call 2 API routes (A1, A2) + S5 cache | complete |
| 12 | Prompt engineering iteration | complete |
| 13 | Wire up Call 3 with request queue (A3, S3) | complete |

**Phase 3 notes:**
- ADR-012 (prompt injection mitigation): created — see `docs/adr/012-prompt-injection-mitigation.md`. Controls specified in `docs/architecture/api.md`.
- Step 11 (S5, alongside A2): `CACHE_MAX_SIZE` (currently 100) may be revised or removed once Redis/Upstash tier is designed.
- Step 13 (A3 + S3): `lib/facts/types.ts`, `lib/facts/generate.ts`, `app/api/facts/route.ts` built. `POST /api/facts` verified in dev server (mock mode): full batch, single-entry, framing-active, empty batch short-circuit, over-limit 400, missing field 400 — all correct. S3 spike updated with `USE_REAL_API` flag and `callRealA3()` path to close the integration.

---

## Phase 4 — Polish

| Step | Work | Status |
|---|---|---|
| 14 | Sort view in AnchorMenu + axis-area indicator (U5 extension) | spike complete |
| 15 | Star field canvas (U6) | spike complete |
| 16 | Mobile testing pass | in progress |
| 17 | Performance audit | not started |
| 18 | Change-state animations (e.g. re-sort, reframe, spectrum load) | complete |
| 19 | Demo polish pass | not started |

---

**Phase 4 notes:**
- Step 14 (U5 sort view): All four sort states verified (actions → sort → apply → back). Active sort indicated in sort view (✓) and actions list (sub-label). Axis-area Treatment B (label replacement with ↕ prefix) implemented and confirmed. Menu closes on APPLY_SORT/CLEAR_SORT per spec. Entry reorder driven by `SortOption.entry_order` per ADR-013. See `artifacts/u5-sort-view/pre-build.md` and `docs/_progress.md` U5 extension notes.
- Step 15 (U6 star field): Vanilla canvas parallax background with three depth layers scrolling at different rates driven by scroll delta from `useSliderScroll`. Canvas positioned via DOM order (first child of stage); batched fill per layer (not per star) for performance. Spike artifact complete with all four exit conditions confirmed and feel values locked in. Integration complete — `ENABLE_STAR_FIELD` toggle in place. See `artifacts/u6-star-field/` and `docs/_progress.md` U6 notes.

---

## Phase 5 — Hosting & Caching

| Step | Work | Status |
|---|---|---|
| 20 | Rate limiting on /api/spectrum (Vercel Edge or Upstash) | not started |
| 21 | Redis/Upstash cache swap (S5 production upgrade) | not started |
| 22 | CACHE_MAX_SIZE review and update | not started |

---

## Phase 6 — Image Fidelity

| Step | Work | Status |
|---|---|---|
| 23 | Image representation consistency — S4 enhancement to avoid semantically-adjacent but incorrect images (e.g. "tsunami" returning a bus with a wave painted on it); approach TBD (query refinement, metadata filtering, confidence thresholding, or validation layer) | not started |
| 24 | Image display refinement — TBD approach: gen-AI-derived transparent-background images generated on demand and cached, or a curated repository of consistent transparent-background images optimised for the dark-field display context | not started |

---

## Phase 7 — Developer Tooling

| Step | Work | Status |
|---|---|---|
| 25 | Tuning panel independence — extract tuning panel from spike artifacts into a standalone shared module, structured to be appended in-situ to staging or production builds without requiring artifact context | complete |
| 26 | Tuning panel export & return prompt — exit conditions as tri-state evaluator in panel; JSON export (schema: tuning-export/v1) capturing changed feel values, exit condition results, status, and optional prompt; clipboard copy + disk write to docs/tuning-sessions/; tuning-export-handler skill routes each status to the correct Claude action | complete |

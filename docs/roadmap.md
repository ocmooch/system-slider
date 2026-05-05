# Roadmap

Development sequence for system-slider. Tracks phase progress at the sequence level — component-level statuses, session notes, and adapter contracts live in `docs/_progress.md`.

**Current position:** Phase 2 complete (steps 8–9 spike complete). Phase 3 in progress. S3 timing feel and A3 spiked out of sequence (Step 13 pre-work complete). S4 spike complete. Step 11 complete: A1 route verified in mock mode, A2 + S5 integrated in Next.js runtime, model migration applied. Step 12 in progress: evaluation harness built (`artifacts/prompt-eval/eval.mjs`); live API runs pending credit availability.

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
| 12 | Prompt engineering iteration | in progress |
| 13 | Wire up Call 3 with request queue (A3, S3) | A3 spike complete · S3 spike complete · integration not started |

**Phase 3 notes:**
- Step 11: Consider cutting ADR-012 (prompt injection mitigation) at the A1 or A2 session — security controls are specified in `docs/architecture/api.md`; ADR only if a formal rationale record is wanted.
- Step 11 (S5, alongside A2): `CACHE_MAX_SIZE` (currently 100) may be revised or removed once Redis/Upstash tier is designed.
- Step 13 (A3 + S3): S3 timing feel spiked out of sequence (`artifacts/s3-request-queue/`); A3 spiked out of sequence (`artifacts/a3-call-3/`). Constants confirmed: `FACTS_DEBOUNCE_MS` 500ms, `FACTS_BATCH_SIZE` 3, timeout 8000ms. Integration not started — wire `POST /api/facts` and connect S3 request queue at this step.

---

## Phase 4 — Polish

| Step | Work | Status |
|---|---|---|
| 14 | Star field canvas (U6) | not started — defer until MDS verified |
| 15 | Mobile testing pass | not started |
| 16 | Performance audit | not started |
| 17 | Demo polish pass | not started |

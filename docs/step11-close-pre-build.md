# Pre-Build Declaration — Step 11 Close: A1 Route Verification + Model Migration

## Session goal

Verify that the `POST /api/validate` route works correctly in the Next.js dev server using mock mode, and apply the model ID migration in `lib/spectrum/generate.ts`. Close out Step 11 in the roadmap and progress tracker.

---

## Current state

- **A1 spike:** complete — adapter contract verified and promoted to `docs/architecture.md`
- **A1 route:** already wired at `app/api/validate/route.ts` calling `lib/validate/validate.ts`
- **A2 + S5:** integrated and verified in Next.js (`app/api/spectrum/`, `lib/spectrum/`) — all five S5 cache semantics confirmed in dev server
- **Step 11 status:** A2+S5 complete; A1 route verification and model migration pending
- **Mock mode:** `USE_LIVE_API` env var not set → all routes use mock simulation layer; live API calls not needed for this session

---

## Work items

| # | Item | File(s) |
|---|---|---|
| 1 | Model migration: `claude-sonnet-4-20250514` → `claude-sonnet-4-6` | `lib/spectrum/generate.ts:4` |
| 2 | Verify A1 route — clean path | `npm run dev` + curl/fetch |
| 3 | Verify A1 route — corrected path | `npm run dev` + curl/fetch |
| 4 | Verify A1 route — ambiguous path | `npm run dev` + curl/fetch |
| 5 | Verify A1 route — guard cases | `npm run dev` + curl/fetch |
| 6 | Update Step 11 status to `complete` | `docs/roadmap.md` |
| 7 | Update A1 status to `built` | `docs/_progress.md` |

---

## Verification procedure

Start the dev server:
```bash
npm run dev
```

Then hit the route for each test case (port is 3000 for Next.js app, not 3001):

```bash
# Clean path — "Bicycle"
curl -s -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"input":"Bicycle"}' | jq

# Corrected path — "Bisycle"
curl -s -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"input":"Bisycle"}' | jq

# Ambiguous path — "Mercury"
curl -s -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"input":"Mercury"}' | jq

# Guard: empty string
curl -s -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"input":""}' | jq

# Guard: 201-char input (route-level reject before lib call)
curl -s -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d "{\"input\":\"$(python3 -c 'print("a"*201)')\"}" | jq
```

---

## Exit conditions

All four must pass:

| # | Condition | Expected |
|---|---|---|
| 1 | Clean path | `{ valid: true, corrected_input: "Bicycle", suggestions: [] }` |
| 2 | Corrected path | `{ valid: true, corrected_input: <corrected form ≠ "Bisycle">, suggestions: [] }` |
| 3 | Ambiguous path | `{ valid: true, corrected_input: ..., suggestions: [<≥2 items>] }` |
| 4 | Guard cases | Empty string → HTTP 400; 201-char input → HTTP 400 |

---

## Key files

| File | Role |
|---|---|
| `app/api/validate/route.ts` | Route handler — enforces MAX_INPUT_LENGTH, calls validateInput() |
| `lib/validate/validate.ts` | A1 implementation — mock simulation layer, 3-path classification |
| `lib/validate/types.ts` | ValidateApiResponse (raw API shape) and ValidateResult (public contract) |
| `lib/spectrum/generate.ts` | A2 implementation — model ID migration target at line 4 |

---

## Adapter contract (already verified)

**Exposes:** `validateInput(input: string): Promise<{ valid: boolean, corrected_input: string, suggestions: string[] }>`

**Route:** `POST /api/validate` — accepts `{ input: string }`, enforces 200-char limit at route boundary, returns adapter contract shape directly.

Contract is at `verified` status in `docs/architecture.md`.

---

## Not in scope

- Live API calls (`USE_LIVE_API=true`) — deferred; Step 12 is prompt engineering on mock first
- U4 UI integration with the route — separate step
- Prompt injection ADR (ADR-012) — optional; decision to cut it has been noted; do it here only if desired
- A3 / S3 integration — Step 13, blocked on Step 12 completion

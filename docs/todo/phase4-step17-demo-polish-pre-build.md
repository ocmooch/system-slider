# Pre-Build Declaration — Step 17: Demo Polish Pass

## Session goal

Final visual and copy review before demo. Address loading states, error states, and edge-case input rendering. Complete the demo setup checklist and do one full run-through without broken states.

---

## Current state

Steps 14–16 complete (U6 star field, mobile testing, performance audit). App is functionally complete. This session is for polish only — no new features, schema changes, or prompt engineering. All work proceeds against live API (`USE_LIVE_API=true`) with the three confirmed demo concepts: Bicycle, Democracy, Observable Universe.

---

## Review areas

### 1. Loading states

Walk through each loading moment and confirm it renders cleanly:

| Moment | Expected |
|---|---|
| Concept submitted → Call 2 firing | Visible loading indicator (spinner or skeleton) on the spectrum view |
| Spectrum loaded → entry images loading | Per-entry image placeholder visible (not broken image icon) |
| Spectrum loaded → facts loading (S3 queue) | Per-entry facts loading state visible (spinner or shimmer) |
| Image fetch returns null | Clean emoji or styled label fallback — not a broken image icon |
| All facts loaded | Loading indicators gone; no visual artifacts |

---

### 2. Error states

Trigger each error path and confirm the UI recovers gracefully:

| Error | How to trigger | Expected |
|---|---|---|
| Call 2 API error | Temporarily set invalid API key | User-recoverable path: error message + re-try affordance |
| Call 3 facts error (transient) | Mock or force a 500 on /api/facts | Per-entry retry button appears (per S3 design: error → retry re-queues at front) |
| Call 3 facts error (permanent) | Mock a 404-like response | Per-entry `failed` state with no retry (per S3 design) |
| Image fetch failure | Search term with no Wikimedia result | Emoji fallback renders; no broken image icon |

---

### 3. Edge-case inputs

Test each with the live input flow (U4):

| Input | Expected |
|---|---|
| Near-200-char concept (e.g., 195 chars) | Accepted; no UI overflow or truncation in display |
| Exactly 200 chars | Accepted |
| 201 chars | Route guard rejects; U4 shows error state |
| Single character (e.g., "A") | Accepted or graceful AMBIGUOUS path |
| Unicode / emoji (e.g., "🚀") | Accepted; displays correctly in all card labels and facts text |

---

### 4. Typography and copy

Read every visible string in the app:

- [ ] No placeholder copy (`TODO`, `lorem ipsum`, `undefined`, `[object Object]`)
- [ ] Call 2 ambiguity suggestions read naturally
- [ ] Facts sentences for demo concepts are accurate and interesting
- [ ] Menu action labels consistent in voice and capitalization
- [ ] Error messages are user-facing (not stack traces or SDK error objects)

---

### 5. Visual consistency

Spot-check across all views:

- [ ] Color tokens used consistently — no hardcoded hex values that deviate from `artifacts/shared/base.css`
- [ ] Feel values baked in — no hard-coded durations or easing values that differ from `feel-values.md`
- [ ] Dark space aesthetic maintained: `--bg-deep` (#0a0a0c) as base; no bright whites or unexpected light surfaces
- [ ] Scale-by-proximity smooth at all anchor positions (test with anchor at position 1 and position N)

---

## Demo setup checklist

Run this immediately before any demo:

- [ ] `npm run dev` (or production build) running and accessible
- [ ] `USE_LIVE_API=true` confirmed in environment
- [ ] `ENABLE_STAR_FIELD=true` confirmed (or `false` if performance verdict from Step 16 requires it)
- [ ] Pre-warm cache: submit "Bicycle", "Democracy", "Observable Universe" once each and wait for spectrum to load
- [ ] Browser: Chrome, full-screen, pointer input visible if screensharing
- [ ] Network: stable connection confirmed (no VPN that adds latency)
- [ ] No console errors or warnings visible in DevTools

---

## Demo script (suggested)

1. Type "Bicycle" → submit → spectrum loads
2. Scroll through entries; observe scale-by-proximity and chrome sync
3. Tap active card; facts panel opens
4. Open menu → re-frame → type a new framing → observe new spectrum
5. Return to anchor via menu
6. Type "Observable Universe" → observe is_extreme placement at spectrum end

---

## Exit conditions

| # | Condition |
|---|---|
| 1 | All loading states render without console errors |
| 2 | All error states produce user-facing recovery UI (not raw error output) |
| 3 | Edge-case input tests pass (or failures filed as post-demo issues) |
| 4 | No placeholder copy visible anywhere in the app |
| 5 | Demo setup checklist complete |
| 6 | Full demo script run-through completed without any broken states |

---

## Not in scope

- New features or UI changes beyond fixing broken states found in this session
- Schema changes
- Prompt engineering iterations (Step 12 — already complete by this point)
- Accessibility audit (post-demo)
- Axis sort feature (deferred post-MDS per ADR)

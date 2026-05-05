# Exit Condition Evaluation — A2: Call 2 Spectrum Generation

## Exit condition

Running `node artifacts/a2-call-2/spike.js` executes all three test cases (Bicycle, Observable Universe, Democracy) sequentially. Each response must:
1. Parse against the declared schema without errors
2. Have `entries.length >= 3`
3. Have exactly one entry where `is_anchor === true`, at the index matching `anchor_position`
4. Have `facts !== null` only for the anchor entry; all other entries have `facts === null`
5. `"Observable Universe"` case: `is_extreme === true`

All five conditions must pass for all three cases. Script prompts for manual confirmation.

---

## Result

**Met**

All 21 checks passed across three cases in mock mode. Manual confirmation received.

**Note on point 4:** `facts: null` for non-anchors is a Call 2 *response* contract check — not a persistent app-state invariant. After Call 3 runs, non-anchor entries in app state will have populated facts. The validator enforces the API contract once at ingestion; it is never re-run against evolving state. Two-schema separation (strict `CallTwoResponseSchema` vs. loose `Entry` state type) to be made explicit when Zod is wired at integration.

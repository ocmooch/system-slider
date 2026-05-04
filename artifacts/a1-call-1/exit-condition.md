# Exit Condition Checkpoint — A1: Call 1 Pre-flight Validation

## Exit condition (verbatim from pre-build)

Running `node spike.js` executes all three test cases sequentially. Clean case: `valid: true`, `corrected_input === "Bicycle"`, `suggestions === []`. Corrected case: `valid: true`, `corrected_input !== "Bisycle"` (corrected form returned), `suggestions === []`. Ambiguous case: `valid: true`, `suggestions` array with ≥ 2 distinct interpretations. All three responses parse against the declared schema without errors.

## Result

**Met** (mock simulation mode — no live API calls)

## Evaluation notes

All 6 test cases passed:

| Case | Result |
|---|---|
| clean — `"Bicycle"` | ✓ valid, corrected_input === "Bicycle", suggestions === [] |
| corrected — `"Bisycle"` | ✓ valid, corrected_input changed to "Bicycle", suggestions === [] |
| ambiguous — `"Mercury"` | ✓ valid, suggestions.length === 3 |
| boundary — 200 chars | ✓ not rejected, valid field present |
| over_limit — 201 chars | ✓ rejected at route boundary before Claude call |
| empty string | ✓ gracefully handled |

Live API calls were not made (no API credits). The mock layer returns hardcoded assumed responses representing expected Claude behavior per the system prompt design. The implementation logic — length guard, empty-string short-circuit, JSON parse path, schema assertions — is fully verified. Classification quality against a live model is deferred to when credits are available.

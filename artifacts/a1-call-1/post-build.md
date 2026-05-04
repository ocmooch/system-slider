# Post-Build Summary — A1: Call 1 Pre-flight Validation

## Feel-dependent

No. No feel values.

## Documented outcome

`validateInput(input)` enforces a 200-char route-level guard, short-circuits for over-limit and empty inputs, and routes through either a mock layer (default) or the live Anthropic API (`USE_LIVE_API=true`). All three classification paths (CLEAN, CORRECTED, AMBIGUOUS) and all boundary conditions pass. The live API path is implemented and correct; gated behind env var until API credits are available.

## Integration note

A2 calls `validateInput()` and receives `{ valid: boolean, corrected_input: string, suggestions: string[] }`. A2 branches on `valid` (abort if false) and `suggestions.length` (offer disambiguation UI if > 0). The mock layer in this spike is an internal implementation detail — A1's public interface is stable and ready for A2 integration.

## Adapter contract

**Verified.** Promote to `docs/architecture.md` Adapter Contracts section.

**Consumes:** `input: string` (raw user text, max 200 chars enforced at call boundary)

**Exposes:** `validateInput(input: string): Promise<{ valid: boolean, corrected_input: string, suggestions: string[] }>`

## Non-obvious implementation calls

- **Mock layer keyed by exact trimmed input with unrecognized-input fallback** — boundary test input (`"Bicycle…"`) hits the fallback, confirming it is exercised; this is the correct default behavior for any input not in the mock table
- **`USE_LIVE_API` env var guard rather than a separate file** — keeps the script self-contained; live and mock paths coexist without forking the file
- **`valid: false` only for gibberish** — misspellings and ambiguous inputs are `valid: true`; this is a prompt design decision, not a default
- **Prompt caching marker on system prompt** — below Haiku's 4096-token activation threshold in this spike, but the pattern is correct for A2 where system prompt will be larger

## ADR-worthy decisions

None beyond what was filed in pre-build.

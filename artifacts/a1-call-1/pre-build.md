# Pre-Build Declaration — A1: Call 1 Pre-flight Validation

> **Artifact format note:** A1 cannot be a browser artifact — the API key must never be in the client bundle (per `docs/architecture/api.md`). Unlike S5 (which needs Next.js `use cache`), A1 only requires Node.js + Anthropic SDK, so it can be evaluated now without app scaffolding. Artifact is a Node.js evaluation script; evaluation is done in the terminal, not the browser.

---

## Spike

**Goal:** Verify that a Call 1 prompt correctly classifies user input as clean, corrected, or ambiguous and returns a well-formed `{ valid, corrected_input, suggestions }` response against all three paths.

**Hardcoded input:** Three test strings, one per path:
- **Clean** — `"Bicycle"` (exact, unambiguous)
- **Corrected** — `"Bisycle"` (misspelling with clear correction)
- **Ambiguous** — `"Mercury"` (planet, element, and car brand)

**Exit condition:** Running `node spike.js` executes all three test cases sequentially. Clean case: `valid: true`, `corrected_input === "Bicycle"`, `suggestions === []`. Corrected case: `valid: true`, `corrected_input !== "Bisycle"` (corrected form returned), `suggestions === []`. Ambiguous case: `valid: true`, `suggestions` array with ≥ 2 distinct interpretations. All three responses parse against the declared schema without errors.

---

## Dependencies

- [x] S1 — constants and schema — `spike complete`
- [x] Anthropic SDK (`@anthropic-ai/sdk`) — external; must be installed before the script runs

---

## Scope

### In scope

- System prompt design for three-path classification (clean / corrected / ambiguous)
- `{ valid, corrected_input, suggestions }` response shape, enforced via structured outputs (`output_config.format`)
- Input length enforcement: reject at 200 chars before forwarding to Claude
- User-turn isolation: raw input goes in `user` turn only, never interpolated into system prompt
- JSON response parsing and error surfacing if Claude returns malformed output

### Out of scope

| Excluded | Reason |
|---|---|
| Next.js API route wrapper | Requires app scaffolding — separate step; this spike produces the callable function only |
| Rate limiting | Vercel Edge / Upstash middleware concern — wired at A2 integration |
| U4 UI integration | Already spiked; U4 consumes A1's output shape, which is now being confirmed |
| Call 2 invocation from A1 | A2 owns that; A1 resolves to its output and stops |
| Prompt injection mitigation beyond user-turn isolation | ADR-012 decision — record if warranted at spike close |

---

## Key implementation calls

- **Model: `claude-haiku-4-5`** — Call 1 is simple text classification; Haiku is sufficient and cost-efficient. Escalate to Sonnet only if classification quality fails on ambiguous cases.
- **User input in `user` turn only** — enforced by prompt structure; matches `docs/architecture/api.md` security requirement; never interpolated into system prompt string
- **200-char limit enforced before SDK call** — route-level guard, not a prompt constraint; reject with error before spending tokens
- **Structured outputs via `output_config.format`** — guarantees valid JSON schema compliance; no string parsing required; `suggestions` always present as `[]` for non-ambiguous cases
- **`valid: false` path** — only for completely unintelligible input (gibberish); misspellings and ambiguous inputs are `valid: true`
- **Prompt caching marker included** — system prompt is below Haiku's 4096-token cache threshold so won't activate in this spike, but pattern is correct for A2 where it will matter

---

## Provisional adapter contract

**Consumes:** `input: string` (raw user text, max 200 chars enforced at call boundary)

**Exposes:** `validateInput(input: string): Promise<{ valid: boolean, corrected_input: string, suggestions: string[] }>`

---

## Open questions and risks

- **`valid: false` path definition** — resolving in this spike: `false` only for unintelligible gibberish; all recognizable inputs (including misspellings, ambiguous) return `valid: true`
- **Prompt injection detection** — not in scope at this spike; flagged for ADR-012 decision at close

# Post-Build Summary — {Component ID}: {Component Name}

> Complete this summary after the artifact has been evaluated — not after generation. Evaluation means the exit condition has been tested in the browser.

---

## What was built

One or two sentences. What mechanism was implemented and what did evaluation reveal? Include any surprises.

---

## Exit condition

**Met / Not met**

If not met: what is missing and what is the path to meeting it?

---

## Implementation calls made

Non-obvious decisions made during the spike that weren't pre-resolved in the declaration. Each entry here must be appended to `docs/decisions/implementation-calls.md` under the component ID.

| Decision | Value or choice | Rationale |
|---|---|---|
| {What was decided} | {The choice made} | {Why — constraint, feel test result, product direction} |

If all calls were pre-declared: `None beyond declaration.`

---

## Divergences from declaration

Anything that changed from the pre-build declaration — scope, excluded items that were included, included items that were dropped, exit condition amended.

| Divergence | Reason |
|---|---|
| {What changed} | {Why it changed mid-spike} |

If none: `None — spike proceeded as declared.`

---

## Confirmed feel values

*Complete this section only if spike was feel-dependent. Append confirmed values to `.claude/skills/artifact-standards/feel-values.md`.*

| Value | Confirmed value | Notes |
|---|---|---|
| {feel value name} | {number} | {what the feel test revealed} |

*If not feel-dependent, delete this section.*

---

## Adapter contract

**Status: Provisional / Verified**

**Consumes:** `{hook or interface}` — `{ field, field }` from `{source}`

**Exposes:** `{hook or interface}` — `{ field, field }`

Provisional contracts live in `_progress.md` session notes. Verified contracts are promoted to the spec Adapter Contracts section — alert the user at promotion. If a verified contract changes: revert component status to `built` and require full re-verification.

---

## What this exposes to adjacent components

Integration note. What does the next spike or component consume from this one? What assumptions does it inherit?

---

## ADR-worthy decisions

Decisions from this spike that cross the ADR threshold — architectural, lasting consequences, reason non-obvious from code alone. Create `docs/adr/NNN-short-title.md` for each.

- {Decision} → `docs/adr/NNN-short-title.md`

If none: `None.`

---

## Suggested next step

One sentence. What should happen next — proceed to the next spike, re-run with revised feel values, address an open question, or hand off to integration?

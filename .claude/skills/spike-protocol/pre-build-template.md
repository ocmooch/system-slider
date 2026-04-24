# Pre-Build Declaration — {Component ID}: {Component Name}

> Complete this declaration in full before writing any code or generating any artifact. The declaration is a commitment — if scope changes mid-spike, stop and revise it before continuing.

---

## Spike

**Goal:** One sentence. What mechanism does this spike evaluate?

**Hardcoded input:** What data is fixed for this spike? Name the source (example JSON, fixture pool, prior spike's output). Must be stable and self-contained — not dependent on anything else being built.

**Exit condition:** A specific, observable behavior that means the spike is done. Not a description of what will be built — a description of what will be true when it's complete.

> Example: "5 entries snap correctly with momentum on desktop. Drag the slider chrome — scroll position follows. Release — snap resolves."

---

## Dependencies

What must be stable before this spike begins?

- [ ] {Dependency} — {status: spike complete / built / verified}

If none: `None — first spike.`

---

## Scope

### In scope

- {Mechanism or behavior this spike owns}
- {Another in-scope item}

### Out of scope

| Excluded | Reason |
|---|---|
| {Feature or behavior} | {Why excluded — deferred to integration / another spike / post-MDS / confirmed omission} |

---

## Key implementation calls

Non-obvious decisions that are already resolved before the spike begins — calls that follow from the spec, a prior decision, or an ADR. Surface anything genuinely unresolved as an open question below instead.

- **{Call}** — {rationale or pointer to ADR/implementation-calls.md}

---

## Feel values

*Complete this section only if this spike is feel-dependent. A spike is feel-dependent if it includes any constant whose correct value can only be judged by running it.*

| Value | Starting point | Notes |
|---|---|---|
| {feel value name} | {number} | {why this starting point / inherited from prior spike?} |

Tuning panel block: current-spike block (this spike's values, expanded) + inherited blocks for prior spikes (collapsed, reduced opacity).

*If not feel-dependent, delete this section.*

---

## Boundary conditions to test

Structural edge cases to evaluate via fixture controls — not feel value rows.

| Condition | How to test |
|---|---|
| Minimum array size | Set fixture slider to 3 entries |
| Maximum array size | Set fixture slider to 15 entries |
| Anchor at first position | Set anchor stepper to 1 |
| Anchor at last position | Set anchor stepper to N |
| {Spike-specific condition} | {How to reproduce with fixture controls} |

---

## Provisional adapter contract

What does this spike consume and expose? Provisional until verified at post-build.

**Consumes:** `{hook or interface}` — `{ field, field }` from `{source}`

**Exposes:** `{hook or interface}` — `{ field, field }`

---

## Open questions and risks

Anything unresolved that could affect the spike outcome. Escalate genuine decision points here before starting — do not discover them mid-build.

- **{Question or risk}** — {what makes it uncertain / what the spike will reveal}

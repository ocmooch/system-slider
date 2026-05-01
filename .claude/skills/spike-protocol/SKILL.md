---
name: spike-protocol
description: Structured evaluation protocol for spike sessions. Manually invoked via /spike-protocol or when a user starts a spike (e.g., "begin a spike for U3", "start the pre-build declaration for U3") or re-enters a prior spike (e.g., "re-entry on U3", "fix the drag behavior in U3"). Governs the full session: pre-build declaration → artifact generation → browser evaluation → post-build summary. Every spike session follows this protocol. Mid-session continuations (e.g., "begin the post-build summary") do not re-invoke the full gate structure.
---

# Spike Protocol

Structured evaluation protocol for isolating and confirming one mechanism per session before integration. Every spike follows the same shape: defined input → isolated scope → observable exit condition → documented outcome → integration note.

Gate structure enforces that declaration happens before code and summary happens after artifact — in that order, no exceptions. Sessions that predated this protocol (U1, U2) logged values retroactively; new sessions do not have that option.

---

## Spike definition

Every spike must have all five elements before a session begins:

1. **Defined input** — hardcoded, stable, not dependent on anything else being built
2. **Isolated scope** — one mechanism only; no app scaffolding around it; explicit list of what is excluded
3. **Exit condition** — a specific observable behavior that means the spike is done, not a description of what will be built
4. **Documented outcome** — one or two sentences at close: what was decided, what the I/O looks like, any surprises
5. **Integration note** — what this spike expects from adjacent components and what it exposes to them

---

## Gate structure

### Pre-build declaration (mandatory before any code is written)

Ensure current `docs/_progress.md` state is in context before proceeding — read it if not already present in this session. The pre-build declaration requires accurate knowledge of existing component statuses and any provisional adapter contracts from adjacent components.

Fill out `pre-build-template.md` inline in chat before generating any artifact. State all of the following:

- Component ID and name
- Defined input
- Isolated scope (including explicit exclusions)
- Exit condition
- If feel-dependent: list each feel value to be tuned and its starting point
- Provisional adapter contract: expected input, exposed output

The declaration is a commitment. If scope needs to change mid-spike, stop and revise the declaration before continuing.

### Evaluation checkpoint rule (applies at every evaluation touchpoint)

Whenever prompting the user to evaluate or approve a spike — at artifact handoff, re-entry, or any mid-session check-in — always state the exit condition verbatim before asking for a response. Never ask "is the exit condition met?" without first stating what it is.

### Artifact handoff (after generating the artifact files)

When presenting the artifact path to the user, always include the exact exit condition from the pre-build declaration verbatim — not a description of what to tune, but the specific observable behavior that means the spike is done. This is what the user evaluates against, not the feel sliders.

Example handoff format:
> Artifact at `artifacts/{spike-id}/`. Run `npm run dev` and open `http://localhost:3001/artifacts/{spike-id}/`.
>
> **Exit condition to evaluate against:** _{paste exact exit condition from pre-build declaration}_

### Post-build summary (mandatory after artifact is evaluated)

Fill out `post-build-template.md` inline in chat after the artifact has been evaluated in the browser — not after generation alone. Record all of the following at spike close:

- Confirmed feel values (if feel-dependent) → append to `.claude/skills/artifact-standards/feel-values.md`
- Documented outcome (1–2 sentences)
- Integration note
- Adapter contract status (governed by `contract-lifecycle` skill):
  - **Provisional** → record in `docs/_progress.md` session notes
  - **Verified** → auto-promote to `docs/architecture.md` Adapter Contracts section; alert user at promotion
- Non-obvious implementation calls → append to `docs/decisions/implementation-calls.md` under component ID
- ADR-worthy decisions → create `docs/adr/NNN-short-title.md`

---

## Supporting files

| File | Purpose |
|---|---|
| `pre-build-template.md` | Template for the pre-build declaration gate |
| `post-build-template.md` | Template for the post-build summary gate |
| `docs/_progress.md` | Living document tracking component statuses, session notes, and provisional adapter contracts. Updated at the close of any session that produces decisions, completed spikes, or resolved blockers. |

Spike artifacts live in `artifacts/{spike-id}/` — see artifact-standards for directory structure and symlink construction.

---

## Feel-dependent classification

A spike is feel-dependent if it includes any constant whose correct value can only be judged by running it — not derived from logic or spec requirements.

**Feel-dependent:** drag friction, snap lerp factor, scale falloff, opacity falloff, velocity cap, chrome lerp, animation timing

**Not feel-dependent:** entry count, boolean flags, structural layout values, constants derived from spec

Feel-dependent spikes require a tuning panel. Scope: feel values only — friction, snap, falloff, velocity cap. Structural values are excluded. Structural boundary conditions are tested via fixture controls (array size slider, anchor position stepper), not feel value rows. Tuning panel default state: collapsed — first action with a scroll spike is to scroll it, not read parameter values.

Tuning panel block structure: current-spike block (expanded, owns only this spike's feel values) + inherited blocks for prior spikes (collapsed, reduced opacity). Inherited scope label pattern: `inherited · {spike-id} {spike-name}`. Each block has its own defaults reset button; footer has a global reset.

---

## Re-entry

Re-engaging a prior spike requires generating a fresh artifact from current `feel-values.md` values. Old artifacts are development history, not living tools — no runtime mechanism exists for them to fetch updated values.

Re-entry fix sequence: isolated spike artifact first, then port via explicit porting checklist. Re-entry work is recorded by amending the existing session notes in `docs/_progress.md` for that component — not as a new entry.

If a re-entry changes a verified adapter contract: revert component status to `built` and require full re-verification before restoring `verified`. Single conservative rule — cost of unnecessary re-verification is time; cost of missed cascade effects is harder to recover from.

---

## Exit condition

A spike session is complete when:
1. The pre-build declaration (pre-build-template.md) was filled out inline in chat and approved before any code was written
2. The spike artifact was generated and evaluated in the browser against the declared exit condition
3. The post-build summary (post-build-template.md) has been completed inline in chat
4. If feel-dependent: confirmed feel values are appended to `.claude/skills/artifact-standards/feel-values.md`
5. All non-obvious implementation calls are appended to `docs/decisions/implementation-calls.md` under the component ID
6. The adapter contract is recorded in `docs/_progress.md` session notes (provisional) or promoted to `docs/architecture.md` (verified)
7. Any ADR-worthy decisions are filed to `docs/adr/NNN-short-title.md`

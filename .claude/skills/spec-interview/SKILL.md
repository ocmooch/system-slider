---
name: spec-interview
description: Spec-driven workflow for open-scope work — new features and major refactors. Plan Mode entry, AskUserQuestion-driven interview to surface overlooked requirements, structured spec emitted to docs/feature-specs/<feature>.md (Requirements / Design / Tasks). Auto-invokes when work is open-scope: new feature work, significant rework of an existing component, or any task where the design space is open enough that an interview pays for itself. Skip for bounded fixes, renames, and deterministic edits. Manually invokable via /spec-interview <feature>.
---

Spec-driven workflow. Replaces the front-end (decision-escalation) of the deprecated [[directed-delegation]] skill. The back-end (post-session logging) is now governed by [[decision-log]].

Adapted from https://gahmed.com/blog/spec-driven-development-claude-code/ with project-specific adaptations: spec files live under `docs/feature-specs/` (avoids collision with `docs/spec.md` hub), progress is hybrid (per-feature during active work, consolidates to `docs/_progress.md` at integration).

---

## When it runs

**Auto-invoke when:**
- The user describes a new feature or major refactor without an existing spec
- The design space is open: multiple plausible shapes, real product or architectural consequences
- The work is wide enough that an interview will surface hidden requirements

**Skip when:**
- Bounded fixes, renames, or deterministic edits (e.g. adding a prop, fixing a named crash, applying feel values from a tuning export, renaming a constant)
- Spike-style iteration on an existing artifact — user says "tweak the feel", "adjust the scroll", "iterate on U3" (use [[spike-protocol]] instead)
- Work fully scoped by an existing spec or ADR — proceed directly

**Manual invocation:** `/spec-interview <feature>` always triggers, regardless of heuristic.

---

## Protocol

### Step 1 — Enter Plan Mode

Plan Mode is the harness-enforced "no code yet" gate. If the user hasn't entered it already, prompt: "I'll draft a spec, not code. Enter Plan Mode (Shift+Tab) or say 'plan mode' and I'll continue."

### Step 2 — Read existing context

Before any questions: read relevant codebase sections, existing ADRs, the project spec hub (`docs/spec.md`), and `docs/_progress.md` entries for related components. For refactors: read the current implementation in full.

Do not skip this. The interview's quality depends on Claude knowing what already exists.

### Step 3 — Interview via AskUserQuestion

Use AskUserQuestion to surface decisions. Target questions at:
- Constraints the user has in mind but hasn't stated
- Edge cases (failure modes, empty states, concurrency, expiry)
- Choices with downstream architectural consequences
- Tradeoffs the user cannot evaluate from prose alone

Group questions in batches of 1–4 per call. Don't interview to exhaustion — surface what matters, draft, iterate.

Use plain language. Avoid jargon where possible so the user can engage with the substance of the choice.

### Step 4 — Draft the spec

Write the spec to `docs/feature-specs/<feature>.md` using the structure below. **Write the file, do not present spec contents inline-only** — see project convention on file-based governance output.

### Step 5 — Iterate

Present the file path; let the user read and revise. If new gaps surface, run one more round of AskUserQuestion (max two rounds total across the session); if gaps remain after that, note them as open questions inline in the spec rather than looping further. Spec is approved when the user confirms it explicitly.

### Step 6 — Exit Plan Mode

Once the spec is approved, exit Plan Mode (via `ExitPlanMode`) so implementation can begin. The spec becomes the working contract for the next session(s).

---

## Spec structure

`docs/feature-specs/<feature>.md` contains three layers:

```markdown
# <feature>

> Status: draft | approved | in-progress | integrated | superseded
> Created: YYYY-MM-DD
> Last updated: YYYY-MM-DD

## Requirements

The **what** and **why**. Problem statement, goals, acceptance criteria, constraints. No solution design here — just what success looks like.

## Design

Architecture decisions, data model changes, API contracts with actual request/response examples, edge cases, error handling. Cite relevant ADRs and existing modules under `docs/spec/`. Flag any new ADRs this design will produce.

## Tasks

Small, atomic steps. Each task touches ≤3 files where possible; if more, explain why. Dependencies explicit. Format:

- [ ] **T1** — Description (files: `path/a.ts`, `path/b.ts`) — depends on: none
- [ ] **T2** — Description (files: `path/c.ts`) — depends on: T1

## See also

- ADRs cited: ADR-NNN, ADR-NNN
- Related spec modules: `docs/spec/<module>.md`
- Adjacent components: U#, S#, A#
```

For refactors, add a fourth section before Tasks:

```markdown
## Current behavior to preserve

Behaviors of the existing implementation that must survive the refactor. Cite specific files and line ranges where they're enforced today.
```

---

## Progress tracking (hybrid pattern)

While the feature is **in active spec-interview / implementation**: progress notes go to `docs/feature-specs/<feature>-progress.md`. Mirrors the blog's per-feature progress doc; keeps spec + its scratch state co-located.

When the feature is **integrated** (component status moves to `integrated` in `docs/spec.md` matrix): consolidate the per-feature progress into `docs/_progress.md` under the component header, then delete `<feature>-progress.md`. The spec file itself stays as historical record.

The single-file `_progress.md` remains the canonical long-term record. Per-feature progress is scratch space for active work.

---

## Exit condition

Session is complete when one of two paths is satisfied:

**Approved path:**
1. `docs/feature-specs/<feature>.md` exists and contains:
   - All three standard layers (Requirements, Design, Tasks)
   - For refactors: a "Current behavior to preserve" section before Tasks
2. The spec status field reads `approved` and the user has explicitly confirmed it
3. ExitPlanMode has been called (Plan Mode is no longer active)
4. Any decisions made during the interview that meet ADR threshold (per [[decision-log]]) are flagged in the spec's `See also` section as "new ADR needed" (filed by [[decision-log]] at implementation close, not here)

**Early-exit path:**
- The partial spec is saved with `Status: draft` and a note explaining the halt
- ExitPlanMode is NOT called — Plan Mode remains active for resume
- No other conditions apply; re-entry continues from the draft

---

## Re-entry

A future session resumes by reading `docs/feature-specs/<feature>.md` and `docs/feature-specs/<feature>-progress.md` (if present). The spec is the recovery point — a fresh session pointed at it should be able to continue implementation without re-interviewing. On the first implementation re-entry, create `docs/feature-specs/<feature>-progress.md` with a session-open entry before writing any code.

If the spec needs material revision mid-implementation, re-invoke `/spec-interview <feature>` to amend rather than editing the spec ad-hoc. Amended specs bump `Last updated` and note the change in the progress doc.

---

## Lineage

Supersedes the front-end (decision-escalation, slice gating) of [[directed-delegation]]. The post-session decision-logging discipline is now [[decision-log]]. See `docs/methodology.md` Lineage section for the migration history.

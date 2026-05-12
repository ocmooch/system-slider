---
name: decision-log
description: Governs post-session decision logging. At session close, append non-obvious implementation calls to docs/decisions/implementation-calls.md under the relevant component header; route ADR-worthy decisions to docs/adr/NNN-short-title.md. Auto-invokes at the end of any S, U, or A session where non-obvious calls were made (see "What gets logged" criteria), or when the user closes a session that produced implementation decisions. Captures learned facts (post-implementation, browser-validated), distinct from spec intent (captured upfront by spec-interview).
---

Post-session decision logging. Captures non-obvious implementation calls *after* they've survived browser evaluation or integration — distinct from upfront intent capture, which is the domain of [[spec-interview]].

Extracted from the back-end of the deprecated [[directed-delegation]] skill. Format and routing rules are unchanged; only the trigger semantics differ (no longer coupled to slice-by-slice gating).

---

## What gets logged

**Log it when:**
- A call is non-obvious from the code or commit alone — a future contributor reading the file would not infer the reasoning
- A call was a real choice between two or more plausible options, even if the "winner" looks deterministic in hindsight
- A constant value, threshold, or convention was set deliberately and the reasoning matters for future tuning
- A call resulted from a browser observation, profiling result, or integration failure that won't be visible later

**Skip it when:**
- The call follows directly from a spec or ADR — cite the spec/ADR instead, don't duplicate
- The reasoning is fully captured in commit message + diff
- The call is pure convention (naming, formatting) with no consequence

---

## Routing

Three tiers by consequence:

### ADR (`docs/adr/NNN-short-title.md`)

**Threshold:** Architectural, lasting consequences for future contributors, reasoning non-obvious from code alone. See `docs/adr/` for examples (14 exist as of 2026-05-12).

**Format:** MADR-lite — title, `Date`, `Status`, then `## Context`, `## Decision`, `## Consequences`. Filed as `NNN-short-title.md` (zero-padded next number).

After filing an ADR, update `docs/spec.md` Key Invariants section if the decision establishes or modifies an invariant — see [[spec-sync]].

### Implementation calls (`docs/decisions/implementation-calls.md`)

**Threshold:** Session-level non-obvious calls below ADR bar. Examples in the existing log: "Drag sensitivity = 1.0 (fixed constant, not feel value)", "Strip query strings before extension validation", "`scrollOffsetRef` typed as MutableRefObject<number>".

**Format:** Append under a component-ID header (`## U3 — Entry Rendering`, `## A2 — Call 2`, etc.). One entry per decision:

```markdown
**[Short title]** — [One- to three-sentence rationale]. [Optional: where it's enforced.]
```

If the component header doesn't exist yet, add it. If a header for this work category already exists (e.g., a previous session logged under `## U3 — Entry Rendering`), append below existing entries — do not create a new duplicate header.

### Session notes (`docs/_progress.md`)

**Threshold:** Component-level record — what was built or changed this session, the high-level shape. Distinct from implementation calls (which are atomic technical decisions) and ADRs (which are architectural).

**Format:** Amend in place under the component's existing header, do not append a new entry. Re-entries update the same section.

---

## Session signals

The skill fires when the user signals end-of-session. Recognized signals include:

- Explicit close: "that's a wrap," "close this out," "end of session," "let's wrap up"
- Work-complete pivot: finishing a component slice and switching to an unrelated topic
- PR or commit instruction following a completed build or integration pass
- Any prompt that implies the decision-making phase for a component is done

When in doubt, a verification pass (confirming no loggable calls) is better than skipping.

---

## Protocol

At session close (when the user signals end-of-session, or when work on a component slice wraps):

1. **List candidates.** Walk through the work done this session. List every non-obvious call you made or the user made.
2. **Route each.** For each candidate, decide: ADR, implementation-call, session-note, or skip (with reason).
3. **Write the entries.** Append to the correct files immediately — do not present inline-only and ask for routing approval after. Files can be revised, but they must exist. (Intentional: bias toward writing. User can always edit or revert.)
4. **Summarize.** Report to the user using this structure:

   ```
   Filed: [list of entries, each with file and component header]
   Skipped: [list with one-line reason each]
   Pending ADR: [title and next number, or "none"]
   spec-sync needed: [yes / no]
   ```
5. **Flag spec-sync triggers.** If any ADR was filed or any invariant changed, note that [[spec-sync]] should run next.

Drift from this protocol is a failure mode — past sessions have produced learned knowledge that was lost because the call was made and never written down.

---

## Interaction with spec-interview

`spec-interview` writes *intent* before implementation. `decision-log` writes *learned facts* after implementation. They are not redundant — a feature's lifecycle has both:

```
spec-interview → docs/feature-specs/<feature>.md   (intent, upfront)
       ↓
   implementation (sessions, browser eval, integration)
       ↓
decision-log → docs/decisions/implementation-calls.md   (learned facts, post-hoc)
            → docs/adr/NNN-*.md                          (architectural decisions)
            → docs/_progress.md                          (session-level record)
```

A spec contains "we will use approach X for reason Y." An implementation-call contains "we tried X with parameter Z; Z=1.0 worked, Z=0.8 produced visible mismatch — locked at 1.0." The spec cannot predict the second sentence.

---

## Exit condition

Session-close logging is complete when:

1. Every non-obvious call from this session is routed (ADR / implementation-call / session-note / explicitly skipped with reason)
2. All entries are written to their target files — not inline-only
3. The user has been told what was filed and what's pending (e.g., an ADR drafted but not yet titled)
4. If any ADR was filed or invariant changed, [[spec-sync]] is flagged for next session

Early exit (session abandoned mid-decision): write what's already resolved, leave a session-note in `_progress.md` describing what's unresolved so re-entry can pick up cleanly. Re-entry note format: state what was resolved, what's still pending routing, and which candidate entries need a decision — enough for the next session to continue without reconstructing context.

---

## Lineage

Inherits the routing and threshold rules from [[directed-delegation]]'s "Decision logging" and "Exit condition" sections (now deprecated). Decoupled from DD's slice-by-slice gating mechanic — logging is now session-close, not slice-close. The shift reflects that gating is better served by [[spec-interview]]'s upfront interview and Plan Mode, leaving decision-log to focus on what it does well: durable capture of learned knowledge.

See `docs/methodology.md` Lineage section for migration history.

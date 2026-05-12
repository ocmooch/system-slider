---
name: directed-delegation
description: SUPERSEDED 2026-05-12. Historical reference only — do not auto-invoke. Replaced by [[spec-interview]] (front-end decision escalation, now Plan Mode + AskUserQuestion) and [[decision-log]] (post-session logging discipline). The original protocol is preserved below for posterity. Do not engage this skill in active sessions.
---

# Superseded

**Status:** Deprecated as of 2026-05-12.
**Replaced by:**
- [[spec-interview]] — handles the front-end decision escalation (now via Plan Mode + the AskUserQuestion harness tool, which is structurally cleaner than DD's inline multiple-choice gates)
- [[decision-log]] — handles the post-session logging discipline (append non-obvious calls to `docs/decisions/implementation-calls.md`, route ADR-worthy items to `docs/adr/`)

**Why deprecated:** DD bundled two distinct disciplines — pre-decision gating and post-decision logging — that turned out to be orthogonal. The harness now provides better mechanisms for the first (Plan Mode is enforced, AskUserQuestion is structured). Splitting the second into its own skill clarifies that learned facts captured *after* implementation are different in kind from intent captured *before* implementation, and that both matter.

**Lineage trace:** See `docs/methodology.md` "Lineage" section.

**For posterity:** The `[DD]` tags in `docs/_progress.md` and the `[DD Session N]` annotations in `docs/.support-ref/.archive/.migration/_delegated.md` and `docs/decisions/implementation-calls.md` mark entries that originated under DD. Those are historical record — they are not edited.

**Should I invoke this skill?** No. It is preserved on disk to keep the source of historical decisions readable, not for active use. If a session looks like it would have triggered DD, route to [[spec-interview]] (if open-scope) or [[decision-log]] (if at session close), or both.

---

# Historical protocol

The following is the original DD protocol as it stood at deprecation. Preserved verbatim for posterity. **Do not follow this in new sessions.**

> All S and U sessions run under DD by default. A sessions (A1–A3) run outside DD by default — API route implementation is contract-driven once the adapter contract is defined.
>
> ---
>
> ## Suspension and re-engagement
>
> DD is suspended for a session when the user opens with an explicit override ("no DD this session", "autonomous this session", or equivalent clear statement). The override applies to that session only — the next session returns to DD by default.
>
> DD can be re-engaged mid-session by invoking `/directed-delegation` explicitly.
>
> ---
>
> ## Protocol
>
> 1. Work through the component slice by slice, one at a time
> 2. At each genuine decision point, present options as multiple choice — do not proceed until a selection is made
> 3. Once all decisions within a slice are resolved, draft the output for that slice and present it
> 4. Do not advance to the next slice until the current one is approved
> 5. At session close, append all non-obvious decisions to `docs/decisions/implementation-calls.md` under the component ID; append ADR-worthy decisions to `docs/adr/`
>
> Drift from this protocol is a failure mode.
>
> ---
>
> ## Genuine decision points
>
> A decision point is genuine when two or more reasonable approaches exist and the choice has meaningful downstream consequences. If a call follows directly from the spec, a prior decision, or clear logical necessity, make it and document it — do not surface it as a choice. If in doubt, present a choice rather than assume.
>
> **Escalate (present as a choice):**
> - Two or more reasonable approaches with real downstream consequences
> - Tradeoffs the user cannot evaluate from a description alone — they need to feel or see it
> - Choices that touch product direction or architectural shape
>
> **Delegate (decide and document):**
> - Calls that follow directly from the spec, a prior decision, or clear logical necessity
> - Naming, formatting, and convention choices with low downstream consequence
> - Technical implementation details where the correct answer is deterministic
>
> ---
>
> ## At decision points
>
> - Use plain language — avoid jargon where possible so the user can engage with the substance of the choice, not the terminology
> - After a choice is made, briefly confirm the reasoning behind it — DD is a delegation of decision-making, not a suspension of explanation
> - If the user questions or pushes back on a call, engage with the substance before revisiting the decision
>
> ---
>
> ## Decision logging
>
> After each session, decisions that don't rise to ADR threshold go into `docs/decisions/implementation-calls.md` under the component ID. ADR-worthy decisions go into `docs/adr/NNN-short-title.md`.
>
> Entry format:
> ```
> - [decision]: [value or choice] — [one-line rationale]
> ```
>
> ADR threshold: architectural, lasting consequences for future contributors, reason non-obvious from code alone. See `docs/adr/` for examples.
>
> ---
>
> ## Exit condition
>
> Session is complete when:
> 1. All worked component slices have been explicitly approved by the user in this session
> 2. No escalated decision points remain unresolved (all gates answered or deferred with user acknowledgment)
> 3. All non-obvious decisions from this session are appended to `docs/decisions/implementation-calls.md` under a header matching the component ID (e.g., `## U3`)
> 4. Any decisions meeting ADR threshold are filed to `docs/adr/NNN-short-title.md`
> 5. If DD was suspended mid-session, steps 3 and 4 still apply to decisions made before suspension
>
> Early exit (incomplete slice work) still requires steps 3–5 before closing.

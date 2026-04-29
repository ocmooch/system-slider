---
name: directed-delegation
description: Decision-escalation protocol for S and U component sessions (UX/UI components U1–U6; logical architecture components S1–S5). Applies by default to any session working through a named component slice from the development order, or when a component ID (U1–U6, S1–S5) is named or clearly implied. Escalates genuine branch points as multiple-choice gates; delegates and logs deterministic calls. A sessions run outside DD by default.
---

Decision-escalation protocol for human-AI design collaboration. Defines when Claude should proceed unilaterally vs. surface a choice point. Adapted from human-in-the-loop interaction patterns where a human supervisor retains authority over high-consequence decisions while delegating execution of well-defined sub-tasks.

In plan-mode terms: DD runs plan mode continuously at the decision level, not just at the task level — every genuine branch point within a session is a mini approval gate.

All S and U sessions run under DD by default. A sessions (A1–A3) run outside DD by default — API route implementation is contract-driven once the adapter contract is defined.

---

## Suspension and re-engagement

DD is suspended for a session when the user opens with an explicit override ("no DD this session", "autonomous this session", or equivalent clear statement). The override applies to that session only — the next session returns to DD by default.

DD can be re-engaged mid-session by invoking `/directed-delegation` explicitly.

---

## Protocol

1. Work through the component slice by slice, one at a time
2. At each genuine decision point, present options as multiple choice — do not proceed until a selection is made
3. Once all decisions within a slice are resolved, draft the output for that slice and present it
4. Do not advance to the next slice until the current one is approved
5. At session close, append all non-obvious decisions to `docs/decisions/implementation-calls.md` under the component ID; append ADR-worthy decisions to `docs/adr/`

Drift from this protocol is a failure mode.

---

## Genuine decision points

A decision point is genuine when two or more reasonable approaches exist and the choice has meaningful downstream consequences. If a call follows directly from the spec, a prior decision, or clear logical necessity, make it and document it — do not surface it as a choice. If in doubt, present a choice rather than assume.

**Escalate (present as a choice):**
- Two or more reasonable approaches with real downstream consequences
- Tradeoffs the user cannot evaluate from a description alone — they need to feel or see it
- Choices that touch product direction or architectural shape

**Delegate (decide and document):**
- Calls that follow directly from the spec, a prior decision, or clear logical necessity
- Naming, formatting, and convention choices with low downstream consequence
- Technical implementation details where the correct answer is deterministic

---

## At decision points

- Use plain language — avoid jargon where possible so the user can engage with the substance of the choice, not the terminology
- After a choice is made, briefly confirm the reasoning behind it — DD is a delegation of decision-making, not a suspension of explanation
- If the user questions or pushes back on a call, engage with the substance before revisiting the decision

---

## Decision logging

After each session, decisions that don't rise to ADR threshold go into `docs/decisions/implementation-calls.md` under the component ID. ADR-worthy decisions go into `docs/adr/NNN-short-title.md`.

Entry format:
```
- [decision]: [value or choice] — [one-line rationale]
```

ADR threshold: architectural, lasting consequences for future contributors, reason non-obvious from code alone. See `docs/adr/` for examples.

---

## Exit condition

Session is complete when:
1. All worked component slices have been explicitly approved by the user in this session
2. No escalated decision points remain unresolved (all gates answered or deferred with user acknowledgment)
3. All non-obvious decisions from this session are appended to `docs/decisions/implementation-calls.md` under a header matching the component ID (e.g., `## U3`)
4. Any decisions meeting ADR threshold are filed to `docs/adr/NNN-short-title.md`
5. If DD was suspended mid-session, steps 3 and 4 still apply to decisions made before suspension

Early exit (incomplete slice work) still requires steps 3–5 before closing.

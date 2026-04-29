---
name: skill-eval
description: Evaluates a target skill for trigger reliability, output shape, and exit condition clarity. Manually invoked; not auto-triggered. Takes a skill name as argument.
---

Meta-skill for evaluating Claude Code skills. Produces a structured four-section report covering trigger reliability, output shape, and exit condition completeness for any target skill. Agnostic across skill archetypes.

---

## Skill archetypes

Before running the protocol, classify the target skill as one of three archetypes — the archetype shapes what "done" means for each phase:

| Archetype | Characteristics | Example |
|---|---|---|
| `reference` | Consulted at generation time; no procedural shape; no session lifecycle | artifact-standards |
| `governance` | Applied to a session or flow; has a start and end; produces logged output | directed-delegation |
| `protocol` | Explicit gate structure; pre/post templates; observable milestones | spike-protocol |

---

## Protocol

### Phase 1 — Target intake

1. Read the target skill's SKILL.md and all companion files in its directory
2. Classify archetype: `reference` | `governance` | `protocol`
3. Record:
   - Current trigger condition (explicit in frontmatter/description, or inferred from text)
   - Current output shape (what artifacts, files, or state changes the skill produces)
   - Current exit condition (explicit section, or inferred — note if inferred)

### Phase 2 — Trigger audit

Generate representative prompts to test trigger reliability:

- **Should-fire prompts (3–5):** prompts where a user would reasonably expect this skill to activate
- **Should-not-fire prompts (2–3):** boundary cases — adjacent topics, similar phrasing, different intent

For each prompt: state PASS / AMBIGUOUS / FAIL with one-line rationale.

A trigger is PASS if the skill's description unambiguously covers the prompt.
A trigger is AMBIGUOUS if reasonable interpretation could go either way.
A trigger is FAIL if the skill's description clearly does not cover the prompt but it should.

### Phase 3 — Output audit

1. Describe the expected output shape: what should exist (files, sections, logged entries, inline report) after the skill has run
2. Evaluate whether SKILL.md specifies this clearly enough for an agent to verify without re-running the skill
3. Rate completeness: COMPLETE | PARTIAL | UNDEFINED
4. List gaps if PARTIAL or UNDEFINED

### Phase 4 — Exit condition audit

1. State the current exit condition (copy exact text if explicit; describe inference if not)
2. Test three properties:
   - **Observable:** Can you check whether the exit condition was met without running the skill again?
   - **Scoped:** Does the exit condition apply to a bounded unit (session, task, file, single invocation)?
   - **Complete:** Does it account for all expected output elements?
3. If any property fails: recommend a revised exit condition — write it in final form, ready to paste into SKILL.md

---

## Report schema

Deliver inline in chat as a markdown report with four sections matching the four phases above. Phase 2 must include 3–5 should-fire prompts and 2–3 should-not-fire prompts.

Conclude with a **Gaps** table:

| Gap | Severity | Recommended fix |
|---|---|---|
| (gap description) | high / medium / low | (specific change to SKILL.md or companion files) |

---

## Exit condition

skill-eval is complete when, in a single response:
1. Archetype has been classified (`reference` | `governance` | `protocol`), stated explicitly
2. Trigger audit includes 3–5 should-fire prompts and 2–3 should-not-fire prompts, each rated PASS / AMBIGUOUS / FAIL with a one-line rationale
3. Output audit includes a COMPLETE | PARTIAL | UNDEFINED rating with listed gaps if not COMPLETE
4. Exit condition has been tested against all three properties (Observable, Scoped, Complete) with pass/fail stated for each
5. The Gaps table is present (populated or marked empty)
6. An explicit offer to edit the target SKILL.md appears in the same response

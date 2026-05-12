# tuning-export-handler

## Trigger

Auto-invokes when a user message contains a JSON block where `"schema": "tuning-export/v1"`. No slash command required. Parse the JSON from the message before responding.

## Receipt (always first)

Open with a one-line summary: `scope · status · N values changed · exit conditions M/T`.

M = count of `exit_conditions.conditions` where `passed === true`; T = total length of that array.

If `prompt` is non-null, surface it immediately after the receipt line — before taking any action.

If `values.changed` contains keys that don't match current `app/constants.ts` (the codebase has drifted since the export), flag the discrepancy before proceeding.

---

## Routing by status

### Pre-routing validation

Before routing, validate the parsed export:

- If the block cannot be parsed as valid JSON: flag the parse error in chat and halt — no file writes.
- If any of `schema`, `status`, or `values` are missing: flag the missing fields in chat and halt.
- If `status` is not one of `values-ready`, `prompt-only`, `exit-conditions-met`, `in-progress`: flag as unrecognized in chat and halt.

### `values-ready`

The developer has adjusted feel values and they are ready to apply.

1. Update `app/constants.ts` — for each key in `values.changed`, find the corresponding constant and update it. Use `values.defaults` to confirm the old value for the diff. Arrays (e.g. `STAR_COUNT`) are updated as full array literals.
2. Update `feel-values.md` — for each changed key, find the corresponding row(s) in `.claude/skills/artifact-standards/feel-values.md` and update the **Value** column. Add new rows if this scope is not yet in the table.
3. If `meta.artifact_id` is non-null: note that `artifacts/{artifact_id}/` is now stale and offer regeneration.
4. If `prompt` is present: read it before acting; incorporate developer context into the update (e.g. if the prompt says "these are still too fast", flag that the update is provisional and suggest further tuning).
5. Log to `docs/decisions/implementation-calls.md` — append under the scope heading: timestamp, changed values, and any rationale from the prompt field.
6. End with a summary of all writes made.

### `prompt-only`

The developer has identified issues. Values are not ready to apply.

1. Read the `prompt` field as the primary input — this is the developer's description of what's wrong.
2. Do NOT modify `app/constants.ts` or `feel-values.md`.
3. Investigate and respond: read relevant code, suggest causes, propose specific changes to try in the next tuning session.
4. If `exit_conditions.conditions` contains failed conditions with notes, treat those notes as additional diagnostic input.
5. Append a brief session summary to `docs/decisions/implementation-calls.md` under the scope heading: "Analysis session — [date] — [one sentence on the issue]."

### `exit-conditions-met`

All exit conditions passed. This triggers the post-build workflow.

1. Verify `exit_conditions.all_passed === true`. If false: flag the inconsistency and halt — do not proceed.
2. If `meta.artifact_id` is non-null:
   a. Create `artifacts/{meta.artifact_id}/exit-condition.md` from the conditions table (table format: `# | Condition | Status | Note`; mark all as Met).
   b. Follow the spike-protocol post-build workflow: generate `artifacts/{meta.artifact_id}/post-build.md` using the post-build template.
3. Apply any `values.changed` to `app/constants.ts` and `feel-values.md` (same as `values-ready` flow).
4. Append confirmed feel values to `.claude/skills/artifact-standards/feel-values.md`.
5. Log to `docs/decisions/implementation-calls.md`.
6. If `prompt` is present: surface it; incorporate into the post-build summary's "Implementation calls" or "Suggested next step" sections.

### `in-progress`

Evaluation is incomplete. Some conditions are still `null`.

1. List the unresolved conditions (those with `passed: null`) by label.
2. List any conditions marked failed, with their notes.
3. Note what's still needed before a clean export can be generated.
4. Do NOT modify any files.
5. Suggest the developer complete evaluation and re-export.

---

## Logging format

Append to `docs/decisions/implementation-calls.md` under the relevant component heading (`## U6`, etc.):

```
**Tuning session [YYYY-MM-DD] — [status]**
[If values changed]: Updated: [list of keys] → [new values]
[If prompt present]: Developer note: "[prompt text]"
```

---

## Key invariants

- Never modify `app/constants.ts` for `prompt-only` or `in-progress` exports.
- Never write `exit-condition.md` or `post-build.md` unless status is `exit-conditions-met` and `all_passed` is confirmed true.
- Always surface the `prompt` field before taking action — it may reframe what the status implies.
- `values.defaults` in the export is the canonical before-state; do not diff against your own memory of what constants were.
- For `exit-conditions-met`: the skill invokes spike-protocol post-build behavior. Read `artifacts/{artifact_id}/pre-build.md` and `.claude/skills/spike-protocol/` for the post-build template.

---

## Exit condition

`tuning-export-handler` is complete when, in a single response:

1. The receipt line appears first (scope · status · N values changed · exit conditions M/T).
2. If `prompt` is non-null, it has been surfaced before any file writes.
3. All routing steps for the detected `status` have been executed:
   - `values-ready`: `app/constants.ts`, `feel-values.md`, and `implementation-calls.md` written; stale artifact noted if applicable; summary of writes provided.
   - `prompt-only`: Analysis given in chat; `implementation-calls.md` appended; no constants or feel-values files modified.
   - `exit-conditions-met`: `exit-condition.md` and `post-build.md` created (if `meta.artifact_id` non-null); `app/constants.ts`, `feel-values.md`, and `implementation-calls.md` written.
   - `in-progress`: Unresolved and failed conditions listed in chat; no files modified; re-export suggested.
4. If pre-routing validation failed: error flagged in chat and no files written.

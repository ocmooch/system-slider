# ADR-014 — Tuning Panel Export Format and Routing

Date: 2026-05-11  
Status: Accepted

## Context

Phase 7 Step 26 adds an export mechanism to the tuning panel. Developers adjust feel values and evaluate exit conditions in the panel, then export a payload for re-submission to Claude Code. The payload must be self-describing, parseable by a skill, and cover four distinct intents: applying ready values, reporting issues without changing values, triggering the post-build workflow, and signaling incomplete evaluation.

Two format candidates were considered: (A) plain markdown with structured sections, (B) JSON with a schema sentinel.

## Decision

Use JSON with a version-pinned schema sentinel: `"schema": "tuning-export/v1"`.

**Sentinel over ad-hoc detection:** The sentinel is a single field Claude can check before reading anything else. It is unambiguous, survives copy-paste, and version-pins for forward compatibility without a media type header.

**Status field with auto-suggestion:** A `status` field (`values-ready | prompt-only | exit-conditions-met | in-progress`) makes Claude's routing explicit. Auto-suggestion from condition state reduces developer friction; the developer can override. This avoids requiring Claude to infer intent from the data shape alone.

**Changed-only diff with defaults:** `values.changed` contains only deviations from `DEFAULT_TUNING`; `values.defaults` carries the prior value for each changed key. This keeps the payload concise and gives Claude a clear before/after without requiring it to know the codebase's current constants.

**Exit conditions as first-class fields:** Conditions travel with the payload rather than being described only in the prompt. This lets the `exit-conditions-met` path reconstruct the `exit-condition.md` file without requiring a second developer communication.

**Prompt field as intent layer:** A free-text `prompt` field surfaces developer context that can't be captured structurally. It is read before action is taken, not after. It is required when status is `prompt-only`; optional otherwise.

**Clipboard as primary, disk write as secondary:** Clipboard works without a server round-trip and is available in all contexts (app, artifact, staging). The optional `/api/dev/tuning-export` disk write creates a session log at `docs/tuning-sessions/` for longitudinal reference. Disk write failure is swallowed — it is never the critical path.

## Consequences

- Claude must detect the sentinel before parsing the rest of the payload. The `tuning-export-handler` skill owns this routing.
- The `status` field must match one of the four string literals exactly; any other value is unrecognized.
- `values.defaults` in the export is the canonical before-state. Claude should not compare against its own knowledge of constants — the export's defaults field is authoritative.
- Future schema versions (`tuning-export/v2`, etc.) may add fields. Skills should be tolerant of unknown keys.
- The disk-write endpoint is gated behind `NEXT_PUBLIC_DEV_TOOLS` and should never be deployed to production.

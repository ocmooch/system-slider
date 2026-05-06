---
name: spec-sync
description: Governance skill that auto-triggers when component-layer files change, evaluates whether docs/spec.md needs updating, proposes changes with exact See also offset/limit values, and requires user approval before applying anything.
---

# spec-sync

Maintains `docs/spec.md` in sync with the codebase. Evaluates changes, drafts proposals, and requires explicit user approval. Never applies changes silently.

---

## Trigger

Auto-invokes at the end of any session where files in these paths were modified:

- `app/components/*.tsx`
- `app/hooks/use*.ts`
- `app/api/*/route.ts`
- `lib/**/*.ts`
- `app/state/types.ts` or `app/state/reducer.ts`
- `app/constants.ts`

Does NOT trigger for: spike artifact files (`.html`, `spike.css`, `spike.js`), docs-only edits, git operations.

---

## File-to-Component Map

| File path | Component ID | Spec section |
|---|---|---|
| `app/hooks/useSliderScroll.ts` | U1 | `### U1 — Scroll Engine` |
| `app/components/SliderChrome.tsx` | U2 | `### U2 — Slider Chrome` |
| `app/components/EntryCard.tsx` | U3 | `### U3 — Entry Card` |
| `app/components/InputFlow.tsx` | U4 | `### U4 — Input Flow` |
| `app/components/AnchorMenu.tsx` | U5 | `### U5 — Anchor Menu` |
| Star field file (TBD) | U6 | `### U6 — Star Field Canvas` |
| `app/constants.ts` | S1 | `### S1 — Constants`, Section 8 |
| `app/state/types.ts`, `app/state/reducer.ts`, `app/state/AppStateProvider.tsx` | S2 | `### S2 — State Management`, Section 3 |
| `app/hooks/useFactsQueue.ts` | S3 | `### S3 — Request Queue` |
| `lib/images/fetchEntryImage.ts`, `app/hooks/useImageLoader.ts` | S4 | `### S4 — Image Sourcing` |
| `lib/spectrum/cache.ts`, `lib/spectrum/generate.ts` | S5 | `### S5 — Server-side Cache` |
| `lib/spectrum/types.ts` | A2, S5 | `### A2`, Section 7 |
| `app/api/validate/route.ts`, `lib/validate/` | A1 | `### A1 — POST /api/validate` |
| `app/api/spectrum/route.ts`, `lib/spectrum/` | A2 | `### A2 — POST /api/spectrum` |
| `app/api/facts/route.ts`, `lib/facts/` | A3 | `### A3 — POST /api/facts` |

---

## Evaluation Process

### Step 1 — Identify affected sections

Match each changed file against the file-to-component map to determine which spec.md sections are affected. spec.md is already loaded in full — reference it directly from session context.

### Step 2 — Assess spec impact

Compare what changed against the warranted-change criteria from spec.md Section 11:

| Change type | Warranted? | Affected spec sections |
|---|---|---|
| Interface/signature change | Yes | Component section + Section 7 if type |
| Status change | Yes | Component section (Status field), Section 10 |
| Constant value changed | Yes | Section 8 table + component section |
| State shape changed | Yes | Section 3 (AppState/Actions) |
| API request/response shape | Yes | Section 6 route block + Section 7 |
| File added | Yes (See also) | All sections referencing the file |
| File renamed | Yes (See also) | All sections referencing the old name |
| File removed | Yes (See also) | All sections referencing the removed file |
| Behavior change (no interface change) | Evaluate | Update if spec describes the behavior |
| Code refactor (no behavior/interface change) | No | None |
| Debugging fix with no spec impact | No | None |

If no warranted change: output `spec-sync: no update required — [one-line reason]` and end.

### Step 3 — Draft spec content changes

Draft exact replacement content for each affected section. Preserve the section format exactly:

```
### ID — Name (ImplementationName)

**File:** path
**Status:** [not started | spike complete | built | integrated | verified]
**Contract:** [— | provisional | built | verified]

[Props/Options/Returns table or description]

Key behavior bullets.

**See also:** `path` [offset=1, limit=N] | `path2` [offset=1, limit=N]
```

Never restructure — only update content within the existing format. No new headers, no reordering.

### Step 4 — Update See also offset/limit values

For every file that was added, renamed, removed, or changed (line count change):

- **Added:** run `wc -l <new-file>` → add to relevant section's See also as `` `path` [offset=1, limit=N] ``
- **Renamed:** grep spec.md for old path → update all occurrences; run `wc -l <new-path>` for new limit
- **Removed:** remove all See also occurrences of that path
- **Line count changed:** run `wc -l <file>` → update limit value in all See also lines that reference it

For architecture.md Design Vision (U6 reference): offset=25, limit=28 — this is a section-specific window, not the full file. If architecture.md's Design Vision section moves, re-grep to find its new offset.

### Step 5 — Calculate version bump

- Minor bump (e.g., 1.1.0 → 1.2.0): component status change, new component added to plan
- Patch bump (e.g., 1.1.0 → 1.1.1): constant value, contract level, data type, See also update

Update the version line at the top of spec.md and the `Last updated` date.

### Step 6 — Escalate to user

Present a consolidated proposal before applying anything. If multiple sections are affected, cover all of them in a single escalation — not separate ones.

**Escalation format:**

```
spec-sync — proposed update

What changed: [brief description of the code changes]
Spec impact: [which Section 11 criterion applies]
Version bump: X.X.X → Y.Y.Y (minor/patch)

Affected sections:
- ### U3 — Entry Card: [describe proposed spec change]
- Section 8: [describe proposed change]

See also updates:
- ### U3: `new/file.tsx` [offset=1, limit=N] added
- ### A2: `old/path.ts` [offset=1, limit=45] → `new/path.ts` [offset=1, limit=52]
(or "none")

Proposed changes:

[Show old content → new content for each affected section]

Apply? [Yes / No]
```

### Step 7 — Apply or decline

**If Yes:** apply all changes atomically using the Edit tool. Update version and date.

**If No:** output `spec-sync: update declined — spec.md unchanged.` Do not touch spec.md.

**If the user requests modifications:** incorporate feedback, re-present the full proposal, ask again.

---

## Exit Conditions

One of:

1. **Update applied** — spec.md reflects the code change; version bumped; date updated; See also offsets current
2. **No update needed** — stated explicitly with one-line justification
3. **Update declined** — stated explicitly; spec.md unchanged

---

## Notes

- spec.md is in full session context — load it directly, no grep or file read needed
- Never apply any change without explicit user approval — not even minor formatting fixes
- If a session changed many components, one consolidated escalation covers all of them
- When uncertain whether a change is spec-worthy, escalate — the user declines if not needed
- See also offset/limit values must be recomputed from actual `wc -l` output, not estimated

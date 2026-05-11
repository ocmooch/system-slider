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

The spec is split: `docs/spec.md` is the always-loaded hub (Doc Map, Overview, Key Invariants, Development Status). Detailed content lives in modules under `docs/spec/` and must be **read on demand** before drafting changes.

| File path | Component ID | Module file | Spec section heading |
|---|---|---|---|
| `app/hooks/useSliderScroll.ts` | U1 | `docs/spec/components.md` | `### U1 — Scroll Engine` |
| `app/components/SliderChrome.tsx` | U2 | `docs/spec/components.md` | `### U2 — Slider Chrome` |
| `app/components/EntryCard.tsx` | U3 | `docs/spec/components.md` | `### U3 — Entry Card` |
| `app/components/InputFlow.tsx` | U4 | `docs/spec/components.md` | `### U4 — Input Flow` |
| `app/components/AnchorMenu.tsx` | U5 | `docs/spec/components.md` | `### U5 — Anchor Menu` |
| `app/components/StarField.tsx` | U6 | `docs/spec/components.md` | `### U6 — Star Field Canvas` |
| `app/constants.ts` | S1 | `docs/spec/architecture.md` + `docs/spec/data.md` | `### S1 — Constants & Schema`, `## Constants` table |
| `app/state/types.ts`, `app/state/reducer.ts`, `app/state/AppStateProvider.tsx` | S2 | `docs/spec/architecture.md` + `docs/spec/data.md` | `### S2 — State Management`, `## State` |
| `app/hooks/useFactsQueue.ts` | S3 | `docs/spec/architecture.md` | `### S3 — Request Queue` |
| `lib/images/fetchEntryImage.ts`, `app/hooks/useImageLoader.ts` | S4 | `docs/spec/architecture.md` | `### S4 — Image Sourcing` |
| `lib/spectrum/cache.ts`, `lib/spectrum/generate.ts` | S5 | `docs/spec/architecture.md` | `### S5 — Server-side Cache` |
| `lib/spectrum/types.ts` | A2, S5 | `docs/spec/architecture.md` + `docs/spec/data.md` | `### A2`, `## Data Types` |
| `app/api/validate/route.ts`, `lib/validate/` | A1 | `docs/spec/architecture.md` | `### A1 — POST /api/validate` |
| `app/api/spectrum/route.ts`, `lib/spectrum/` | A2 | `docs/spec/architecture.md` | `### A2 — POST /api/spectrum` |
| `app/api/facts/route.ts`, `lib/facts/` | A3 | `docs/spec/architecture.md` | `### A3 — POST /api/facts` |

Changes that affect Key Invariants, Development Status, or the Doc Map itself touch the hub (`docs/spec.md`) directly. All other content edits land in the relevant module file.

---

## Evaluation Process

### Step 1 — Identify affected sections, then load the right files

Match each changed file against the file-to-component map to determine which module(s) and section(s) are affected. The hub (`docs/spec.md`) is already in session context — its Doc Map, Key Invariants, and Development Status are available without a `Read`. **Module content is not in context** — read the relevant module file(s) listed in the map column before drafting any change.

If a change touches a Key Invariant, the Development Status matrix, or the Doc Map itself, also work in the hub. Otherwise the change is module-internal.

### Step 2 — Assess spec impact

Compare what changed against the warranted-change criteria in `docs/spec/maintenance.md`:

| Change type | Warranted? | Where it lands |
|---|---|---|
| Interface/signature change | Yes | Component section in `components.md` (+ `data.md` § Data Types if a type changed) |
| Status change | Yes | Component section (Status field) in the relevant module + hub Development Status matrix |
| Constant value changed | Yes | `data.md` § Constants + the component section that names it |
| State shape changed | Yes | `data.md` § State (AppState/Actions) |
| API request/response shape | Yes | `architecture.md` route block (+ `data.md` § Data Types if a type changed) |
| Key Invariant added or revised | Yes | Hub § Key Invariants |
| File added | Yes (See also) | All module sections referencing the file |
| File renamed | Yes (See also) | All module sections referencing the old name |
| File removed | Yes (See also) | All module sections referencing the removed file |
| Behavior change (no interface change) | Evaluate | Update if a module describes the behavior |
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

**See also:** `path` | `path2` | `path3` [offset=N, limit=M]
```

Never restructure — only update content within the existing format. No new headers, no reordering.

### Step 4 — Update See also offset/limit values

For every file that was added, renamed, removed, or changed (line count change):

- **Added:** bare `` `path` `` in the relevant See also — no annotation for full-file reads. Use `[offset=N, limit=M]` (offset ≥ 1, both required) only when the target section is materially less than the full file; the criterion is ratio, not absolute file size.
- **Renamed:** grep spec.md for old path → update all occurrences with the new path; preserve any existing `[offset=N, limit=M]` annotation if the window is still valid, or recalculate if the section moved.
- **Removed:** remove all See also occurrences of that path.
- **Line count changed:** no action needed for bare-path references. If the file has a `[offset=N, limit=M]` annotation (windowed read), verify the window still captures the intended section; update offset/limit if the section moved.

For architecture.md Design Vision (U6 reference): offset=25, limit=28 — this is a section-specific window, not the full file. If architecture.md's Design Vision section moves, re-grep to find its new offset.

### Step 5 — Calculate version bump

The hub (`docs/spec.md`) holds the single canonical version for the whole spec, including all modules. Even module-only edits bump the version on the hub.

- Major bump (e.g., 1.x.x → 2.0.0): phase transition; structural rework of the hub-and-modules layout
- Minor bump (e.g., 1.2.x → 1.3.0): component status change; new component added to plan
- Patch bump (e.g., 1.2.1 → 1.2.2): constant value, contract level, data type, See also update; module-internal content edits with no contract change

Update the version line and `Last updated` date at the top of `docs/spec.md`.

### Step 6 — Escalate to user

Present a consolidated proposal before applying anything. If multiple sections are affected, cover all of them in a single escalation — not separate ones.

**Escalation format:**

```
spec-sync — proposed update

What changed: [brief description of the code changes]
Spec impact: [which `docs/spec/maintenance.md` criterion applies]
Version bump: X.X.X → Y.Y.Y (major/minor/patch)

Affected sections:
- `docs/spec/components.md` § U3 — Entry Card: [describe proposed spec change]
- `docs/spec/data.md` § Constants: [describe proposed change]
- (and/or hub `docs/spec.md` § Development Status, § Key Invariants, § Doc Map)

See also updates:
- U3: `new/file.tsx` added (bare path — full-file reference)
- A2: `old/path.ts` → `new/path.ts` (bare path, rename only)
(or "none")

Proposed changes:

[Show old content → new content for each affected section]

Apply? [Yes / No]
```

### Step 7 — Apply or decline

**If Yes:** apply all changes atomically using the Edit tool. Update version and date. Output: `spec-sync: applied — spec.md updated to vX.Y.Z.`

**If No:** output `spec-sync: update declined — spec.md unchanged.` Do not touch spec.md.

**If the user requests modifications:** incorporate feedback, re-present the full proposal, ask again.

---

## Exit Conditions

One of:

1. **Update applied** — output `spec-sync: applied — spec.md updated to vX.Y.Z.`; spec.md reflects the code change; version bumped; date updated; See also offsets current
2. **No update needed** — stated explicitly with one-line justification
3. **Update declined** — stated explicitly; spec.md unchanged

---

## Notes

- The hub (`docs/spec.md`) is in full session context — Doc Map, Key Invariants, and Development Status are available without a read. Modules (`docs/spec/*.md`) are not — read them before drafting changes.
- Never apply any change without explicit user approval — not even minor formatting fixes
- If a session changed many components, one consolidated escalation covers all of them (across hub + modules if needed)
- When uncertain whether a change is spec-worthy, escalate — the user declines if not needed
- See also: full-file references are bare paths — no offset or limit. Only windowed reads (limit < total file lines) use `[offset=N, limit=M]`, with offset ≥ 1 and both values always present.

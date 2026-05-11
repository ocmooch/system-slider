> Module of `docs/spec.md`. See `../spec.md` for Overview, Key Invariants, Development Status, and Doc Map.

# Maintenance Protocol

This module covers the rules for maintaining the spec hub (`docs/spec.md`) and its modules (`docs/spec/*.md`). For component contracts, see `components.md`. For adapters and API routes, see `architecture.md`. For state/types/constants, see `data.md`.

---

## What spec.md and its modules cover

Current state only. No history, no rationale, no implementation notes. If anything in the hub or any module describes something that no longer exists, it is wrong and should be corrected immediately.

**Surface layout:**
- `docs/spec.md` (hub, always-loaded) — Doc Map, Overview, Key Invariants, Development Status.
- `docs/spec/components.md` — Design Vision + U1–U6 contracts.
- `docs/spec/architecture.md` — S1–S5 + A1–A3.
- `docs/spec/data.md` — State, data types, constants table.
- `docs/spec/maintenance.md` — this file.

---

## What warrants an update (include in the same PR)

- A component's status changes (e.g., integrated → verified) — hub Development Status + the relevant module section
- An adapter contract is promoted, reverted, or changed — `architecture.md`
- An API request or response shape changes — `architecture.md` + `data.md` if a type is affected
- The AppState shape or any Action type changes — `data.md`
- A constant value changes or a new constant is added to `app/constants.ts` — `data.md` § Constants
- A development phase transitions — hub Development Status
- The design vision changes in a material way — `components.md` § Design Vision
- A new component (U/S/A) is added to the plan — hub Development Status + the relevant module
- A new Key Invariant is added or an existing one is revised — hub Key Invariants

## What does not warrant an update

- Session notes, spike transcripts, implementation gotchas → `docs/_progress.md`
- Code refactoring that does not change interfaces or observable behavior
- ADR rationale additions
- Debugging work with no spec impact
- Spike-local decisions not promoted to the app
- Artifact feel values → `/.claude/skills/artifact-standards/feel-values.md`

---

## Protocol

1. **Atomic.** Spec updates (hub or module) are included in the PR that causes the change — never in a standalone catch-up pass.
2. **Targeted.** Update only the affected section(s) in the affected file(s). No wholesale rewrites.
3. **Version bump.** Update the version line at the top of `docs/spec.md` (the hub holds the single canonical version for the whole spec, including modules):
   - **Major** (e.g., 1.x.x → 2.0.0): phase transition (e.g., Phase 3 → 4); or structural rework of the hub-and-modules layout itself
   - **Minor** (e.g., 1.2.x → 1.3.0): component status change; new component added
   - **Patch** (e.g., 1.2.1 → 1.2.2): constant value, contract level, data type, See also update; module-internal content edits with no contract change
4. **Trigger check.** Before merging any PR: "Does this change warrant a spec update?" If yes, include it. If no, note it in the PR description.
5. **No accumulation.** Stale sections are corrected at discovery, not deferred.
6. **See also maintenance.** When source files are added, renamed, or removed, update the **See also** line in the relevant module section. These links are the navigation bridge from spec to code — stale paths defeat their purpose.
7. **Doc Map maintenance.** When a new doc is added to `docs/` that warrants on-demand reading, add it to the hub's Doc Map (`docs/spec.md` § Doc Map). When a doc is removed or moved, remove or update its Doc Map entry in the same PR.

---

## Referencing this spec efficiently

`docs/spec.md` (the hub) is auto-loaded in full every session via `CLAUDE.md` (`@./docs/spec.md`). It contains the Doc Map, Overview, Key Invariants, and Development Status — no `Read` required for those.

Detail content lives in the modules under `docs/spec/`. Read them on demand using the normal `Read` tool — they are listed in the hub's Doc Map.

Each component section in `components.md`, `architecture.md`, and `data.md` ends with a **See also** line. Annotation rules:
- Full-file references: bare path only — `Read` with no parameters loads the complete file (all currently referenced files are < 2000 lines)
- Windowed reads (limit < total file lines): `[offset=N, limit=M]` with both values — offset may be 1 or greater

The only annotated reference in the current spec is `docs/architecture.md [offset=25, limit=28]` (Design Vision section in `components.md` § U6). If a future reference targets a partial section of a large file, add both offset and limit.

The spec-sync skill keeps See also paths current; it no longer tracks line counts for full-file references.

# Feature specs

Spec files produced by the `spec-interview` skill, one per feature or major refactor. Each file captures **intent before implementation** — Requirements (what + why), Design (how), Tasks (atomic steps).

Distinct from `docs/spec.md` (the always-loaded application spec hub) and `docs/spec/*.md` (on-demand reference modules under the hub). Files here are scoped per-feature and have a lifecycle: draft → approved → in-progress → integrated → superseded.

## Conventions

- **Filename:** `<feature>.md` — short kebab-case slug. Example: `audio-cues.md`, `mobile-touch-pass.md`.
- **Co-located progress:** during active spec-interview work, a `<feature>-progress.md` may sit alongside the spec for session-by-session scratch notes. At integration, those notes consolidate into `docs/_progress.md` under the relevant component header and the `<feature>-progress.md` is deleted. The spec itself stays as historical record.
- **Status header:** every spec carries `Status: draft | approved | in-progress | integrated | superseded` and `Created` / `Last updated` dates.
- **See also:** every spec ends with a See also block listing cited ADRs, related spec modules, and adjacent components.

## Lifecycle

| Status | Meaning |
|---|---|
| `draft` | Spec-interview in progress; not yet approved. May be incomplete. |
| `approved` | User has explicitly approved the spec. Implementation may begin. |
| `in-progress` | Implementation underway; progress notes in co-located `<feature>-progress.md`. |
| `integrated` | Feature is shipped. Component status in `docs/spec.md` matrix is `integrated`. Progress consolidated into `docs/_progress.md`. |
| `superseded` | Replaced by a later spec. The replacing spec links back via See also. Original is preserved here. |

## Why a separate directory

`docs/spec.md` is the application-wide spec hub — always loaded, always authoritative for the current shape of the app. `docs/feature-specs/` is per-feature design history — a spec was the intent at a moment in time, may diverge from final implementation, and serves as the recovery point for paused or multi-session feature work.

A future contributor reading the codebase finds *current shape* in `docs/spec.md`. They find *why and how a feature came to be* by tracing back through `docs/feature-specs/` and the cited ADRs.

## Lineage

This directory replaces the implicit "design happens in chat" mode of the deprecated `directed-delegation` skill. See `docs/methodology.md` Lineage section.

# AGENTS.md / CLAUDE.md

`CLAUDE.md` is a symlink to this file.

## Project

`system-slider` is a horizontally-scrolling, snapping entry slider built with Next.js 15. Development proceeded through **spike artifacts** (exploratory HTML/CSS/JS prototypes) before full app implementation. The app is now feature-complete for the MVP (U1–U5, S1–S5, A1–A3 all built). Currently in **Phase 4 — polish**: U6 star field canvas, mobile testing pass, performance audit, demo polish.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router), TypeScript |
| State | `useReducer` + `useContext` via `useAppState` hook |
| Styling | Tailwind CSS |
| AI | `@anthropic-ai/sdk` via adapter functions in `lib/` |
| Images | Wikimedia Commons via `fetchEntryImage` adapter |
| Hosting | Vercel |

## Repo structure

```
app/
  api/                               — /validate (A1), /spectrum (A2), /facts (A3)
  components/                        — InputFlow (U4), SliderView, EntryCard (U3), SliderChrome (U2), AnchorMenu (U5)
  hooks/                             — useSliderScroll (U1), useImageLoader, useFactsQueue (S3)
  state/                             — AppStateProvider, reducer, types
  constants.ts                       — Named constants
  page.tsx                           — Root page (InputFlow | SliderView toggle)
lib/
  spectrum/                          — generate.ts, cache.ts, types.ts (A2 / S5)
  facts/                             — generate.ts, types.ts (A3)
  validate/                          — validate.ts, types.ts (A1)
  images/                            — fetchEntryImage.ts (S4)
artifacts/
  shared/                            — base.css, components.css, tuning-panel.css/.js, fixture.js
  {spike-id}/                        — index.html, spike.css, spike.js (reference / re-entry)
.claude/skills/artifact-standards/   — Scaffold documentation and feel-values table
docs/adr/                            — Architecture Decision Records
docs/decisions/                      — Session-level implementation calls log
docs/spec.md                         — App specification: interfaces, types, constants, status, invariants (primary reference)
docs/architecture.md                 — Adapter doctrine, scroll principles, verified contracts, integration debugging
docs/architecture/api.md             — API design, JSON schema, image sourcing, loading strategy
docs/_progress.md                    — Living component tracking (statuses, session notes, provisional contracts)
docs/roadmap.md                      — Phase-by-phase development sequence and current position
```

## Project specification

@./docs/spec.md

`docs/spec.md` is loaded in full above. It is the canonical reference for component interfaces, data types, API contracts, configuration constants, key invariants, and build status. Each component section (U1–U6, S1–S5, A1–A3) ends with **See also** links. Full-file references are bare paths — read with `Read` and no parameters. Windowed reads include `[offset=N, limit=M]` (both values, offset ≥ 1) — currently only `docs/architecture.md [offset=25, limit=28]`.

## Architecture reference

`docs/architecture.md` covers adapter pattern doctrine, scroll implementation principles, verified adapter contracts, and integration debugging protocol.

**Read when:** adapter boundary work; contract design or promotion; integration debugging.  
**Skip for:** component implementation work (use `docs/spec.md` for component detail instead).

## Commands

```bash
npm run dev            # Next.js app at http://localhost:3000
npm run dev:artifacts  # Spike artifact server at http://localhost:3001/{spike-id}/
npm run build          # Production build
```

## Skill: artifact-standards

Auto-invoked when generating any spike artifact. Canonical scaffold reference:

| File | Contents |
|---|---|
| `css-variables.md` | Color palette (CSS custom properties) and base reset |
| `components.md` | Entry cards, slider chrome, debug bar — CSS and markup |
| `tuning-panel.md` | Tuning panel — structure, CSS, markup template, control behaviors |
| `feel-values.md` | Confirmed feel value defaults (single source of truth) |
| `fixture.md` | 15-entry fixture data pool, runtime behavior, boundary test cases |

**Always consult `feel-values.md` before generating an artifact.** New spikes append confirmed feel values at spike close.

## Conventions

- **ADRs** — `docs/adr/NNN-short-title.md` (zero-padded). MADR-lite: title, `Date`, `Status`, then `## Context`, `## Decision`, `## Consequences`.
- **Spike artifacts** — generated files; stale when feel values change. Regenerate from current `feel-values.md`.
- **PRs** — remind the user to validate before opening: `/skill-eval` for skill changes; browser verification for artifact changes.
- **AI-assisted commits** — trailers required per `~/.claude/CLAUDE.md`.
- **Example response data** — strip `_label` (dev-only key) before any component consumes data from `docs/.support-ref/.archive/.migration/example-responses.json`.

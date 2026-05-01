# AGENTS.md / CLAUDE.md

`CLAUDE.md` is a symlink to this file.

## Project

`system-slider` is a UI prototyping project for a horizontally-scrolling, snapping entry slider. Work proceeds through **spike artifacts** — multi-file HTML/CSS/JS components assembled from shared scaffold references and evaluated for feel/interaction quality before values are locked in.

## Stack

- **Artifacts** — `artifacts/{spike-id}/` (index.html, spike.css, spike.js); shared scaffold in `artifacts/shared/`; served via `npm run dev` at `http://localhost:3001/artifacts/{spike-id}/`
- **Styles** — CSS custom properties; design tokens in `artifacts/shared/base.css`; spike-specific overrides in `spike.css`
- **Logic** — vanilla JS; globals-based (no ES modules)
- **Generation** — Claude Code CLI using artifact-standards skill as canonical scaffold reference

## Repo structure

```
artifacts/
  shared/                          — base.css, components.css, tuning-panel.css/.js, fixture.js
  {spike-id}/                      — index.html, spike.css, spike.js
.claude/skills/artifact-standards/ — scaffold documentation and feel-values table
docs/adr/                          — Architecture Decision Records
docs/decisions/                    — session-level implementation calls log
docs/architecture.md               — adapter pattern, design vision, state, scroll, constants, adapter contracts (read on demand)
docs/architecture/api.md           — API calls, JSON schema, image sourcing, loading strategy (consult during A and S3/S4 sessions)
docs/_progress.md                  — living component tracking (statuses, session notes, provisional adapter contracts)
docs/roadmap.md                    — phase-by-phase development sequence and current position
```

Application source not yet scaffolded; codebase contains only spike artifacts and shared scaffold.

## Architecture reference

`docs/architecture.md` covers: design vision, adapter pattern and interfaces, state management, scroll implementation, configuration constants, and adapter contract lifecycle.

**Read when:** adapter boundary work (`useSliderScroll`, `useAppState`, `fetchEntryImage`, cache interface); contract design or promotion; A-series or S-series component implementation; introducing a new numeric constant; design vision questions.

**Skip for:** spike artifact generation, CSS/JS edits, documentation updates, git operations.

Access: `Read docs/architecture.md` or `#docs/architecture.md` for a single-turn reference.

## Commands

```bash
npm run dev    # start dev server at http://localhost:3001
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

## Application stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| State | Native useReducer + useContext (`useAppState` hook) |
| Styling | Tailwind CSS |
| Animation / scroll | Custom implementation (`useSliderScroll` hook) |
| Canvas (star field) | Vanilla canvas API |
| AI | Anthropic API via `@anthropic-ai/sdk` |
| Images | Wikimedia Commons API (MVP) via `fetchEntryImage` adapter |
| Hosting | Vercel |
| Container | Docker (node:lts-slim) |

## Hardcoded example responses

UI is built against hardcoded JSON before prompt engineering — decouples UI from API reliability. Three examples in `docs/.support-ref/.migration/example-responses.json`:

- `"Bicycle"` — mechanical complexity axis; mid-placement
- `"Observable Universe"` — physical size axis; `is_extreme: true` case
- `"Democracy"` — non-physical axis

**Strip `_label`** (dev-only key) before any component consumes this data.

## Git branch model

```
main ← stable; receives merges from dev only
  └── dev ← integration; receives merges from feature branches only
        └── feature/<name> ← all work; always cut from dev
```

- PRs always target `dev`, never `main` directly
- `dev` → `main` is an explicit promotion step, never implicit
- Validate before opening a PR: `/skill-eval` for skill changes; browser verification for artifact changes

## Conventions

- **ADRs** — `docs/adr/NNN-short-title.md` (zero-padded). MADR-lite: title, `Date`, `Status`, then `## Context`, `## Decision`, `## Consequences`.
- **Spike artifacts** — generated files; stale when feel values change. Regenerate from current `feel-values.md`.
- **AI-assisted commits** — trailers required per `~/.claude/CLAUDE.md`.

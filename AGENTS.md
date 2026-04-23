# AGENTS.md / CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) and other AI coding agents when working with code in this repository. `CLAUDE.md` is a symlink to this file — `AGENTS.md` is the source of truth.

## Project

`system-slider` is a UI prototyping project for a horizontally-scrolling, snapping entry slider. Work happens through **spike artifacts** — standalone HTML files generated from shared scaffold references and evaluated for feel/interaction quality before values are locked in.

## Repo structure

```
.claude/skills/artifact-standards/   — shared scaffold references (CSS, components, fixture, feel values, tuning panel)
docs/adr/                            — Architecture Decision Records
```

No application source code — artifacts are generated on demand from the skill references.

## Skill: artifact-standards

Auto-invoked when generating any spike artifact. Contains the canonical scaffold for all spikes:

| File | Contents |
|---|---|
| `css-variables.md` | Color palette (CSS custom properties) and base reset |
| `components.md` | Entry cards, slider chrome, debug bar — CSS and markup |
| `tuning-panel.md` | Tuning panel — structure, all CSS, markup template, control behaviors |
| `feel-values.md` | Confirmed feel value defaults (single source of truth) |
| `fixture.md` | 15-entry fixture data pool, runtime behavior, boundary test cases |

**Always consult `feel-values.md` before generating an artifact.** New spikes append their confirmed feel values to that table at spike close.

## Conventions

- **ADRs** live in `docs/adr/`. Add one when making a significant architectural decision. Use the format `docs/adr/NNN-short-title.md`.
- **Spike artifacts** are static HTML snapshots. When confirmed feel values change, prior artifacts become stale — re-engaging a prior spike requires generating a fresh artifact from current values in `feel-values.md`.
- **Custom skills** for Claude Code go in `.claude/skills/`. Each skill is a markdown file describing a repeatable task the agent should know how to perform.

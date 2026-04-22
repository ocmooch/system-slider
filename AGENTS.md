# AGENTS.md / CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) and other AI coding agents when working with code in this repository. `CLAUDE.md` is a symlink to this file — `AGENTS.md` is the source of truth.

## Status

Early scaffold — no application code yet. Update this file with build commands, architecture notes, and development workflows once the project is initialized.

## Repo structure

```
.claude/skills/   — custom Claude Code skills (currently empty)
docs/adr/         — Architecture Decision Records (currently empty)
```

## Conventions

- **ADRs** live in `docs/adr/`. Add one when making a significant architectural decision. Use the format `docs/adr/NNN-short-title.md`.
- **Custom skills** for Claude Code go in `.claude/skills/`. Each skill is a markdown file describing a repeatable task the agent should know how to perform.

## Rules

- All named constants must be imported from a single shared constants file. Never inline a numeric or boolean literal where a named constant exists or should exist.

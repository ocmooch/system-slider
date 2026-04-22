# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, etc.) when working with code in this repository.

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

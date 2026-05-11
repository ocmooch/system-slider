# Methodology

How this project is run inside Claude Code. Written for future-self and collaborators picking this up cold.

---

## The shape of it

Work happens through **spike sessions** — short, focused interactions that isolate one mechanism, evaluate it in the browser, and lock in values before integration. Each spike produces a standalone HTML artifact and a decision record. The skills below govern how sessions run; the docs below record what was decided.

No speculative implementation. No coupling before isolation. Every mechanism is confirmed before it's integrated.

---

## Skills

Six Claude Code custom skills in `.claude/skills/`. Each has a `SKILL.md` that defines its trigger, behavior, and exit condition.

| Skill | Archetype | When it runs |
|---|---|---|
| `spike-protocol` | protocol | Any spike session — manually invoked or triggered by "begin a spike for X" |
| `artifact-standards` | reference | Auto-invokes when generating or regenerating a spike artifact |
| `directed-delegation` | governance | Any S or U component session by default; A sessions run outside DD |
| `contract-lifecycle` | governance | When a component's contract status changes, or when debugging integration failures |
| `spec-sync` | governance | After any session that modifies component-layer files (app/components/, app/hooks/, app/api/, lib/, app/state/, app/constants.ts) |
| `skill-eval` | protocol | Manually invoked to evaluate a target skill |

Skills are evaluated with `skill-eval` before merging changes. The evaluation produces a structured four-section report (trigger audit, output audit, exit condition audit) and a gaps table.

---

## Spike session shape

Every spike follows the same structure, enforced by `spike-protocol`:

1. **Pre-build declaration** — inline in chat, approved before any code is written. States component ID, defined input, isolated scope, exit condition, feel values (if feel-dependent), and provisional adapter contract.
2. **Artifact generation** — standalone `.html` file at repo root, named `{component-id}-{descriptor}.html`. `artifact-standards` auto-invokes and reads all five scaffold files before generating.
3. **Browser evaluation** — artifact opened directly in browser and evaluated against the declared exit condition.
4. **Post-build summary** — inline in chat after evaluation. Records outcome, confirmed feel values, implementation calls, and adapter contract status.

Feel-dependent spikes include a tuning panel in the artifact (collapsed by default). Confirmed feel values are appended to `.claude/skills/artifact-standards/feel-values.md` at spike close — single source of truth.

---

## Decision logging

Three tiers, by consequence:

**ADRs** (`docs/adr/`) — Architectural decisions with lasting consequences and non-obvious rationale. MADR-lite format: title, date, status, context, decision, consequences. Filed as `NNN-short-title.md` (zero-padded). 12 exist covering adapter pattern, animation loop, scroll position, state management, two-tier axis, facts framing, entry count, chrome source, chrome drag, fixture controls, framing snapshots, prompt injection mitigation.

**Implementation calls** (`docs/decisions/implementation-calls.md`) — Session-level non-obvious calls that don't rise to ADR threshold. Filed under component ID header at session close. Format: `- [decision]: [value or choice] — [one-line rationale]`.

**Session notes** (`docs/_progress.md`) — Component-level record. Every spike appends notes under the component's header: what was built, tuning decisions, confirmed adapter contract. Amended in place on re-entry, not appended as new entries.

---

## Adapter contract lifecycle

Governed by the `contract-lifecycle` skill. Three stages:

- **Provisional** — drafted at spike close. Recorded in `docs/_progress.md` session notes. Not stable; may change as adjacent spikes reveal new requirements.
- **Built** — implementation exists and conforms. Contract still in session notes.
- **Verified** — tested in integration, contract confirmed stable. Promoted to the Adapter Contracts section of `docs/architecture.md`; user alerted explicitly. If a verified contract changes, component reverts to `built` — no exceptions.

---

## Where things live

| What | Where |
|---|---|
| **App spec hub (Doc Map, Overview, Key Invariants, Status)** | **`docs/spec.md`** — auto-loaded every session via AGENTS.md |
| Spec detail modules (components, architecture, data, maintenance) | `docs/spec/*.md` — on-demand via the hub's Doc Map |
| Component statuses, session notes, provisional contracts | `docs/_progress.md` |
| Verified adapter contracts | `docs/architecture.md` — Adapter Contracts section |
| Core architecture (always in context) | `docs/architecture.md` |
| API design, JSON schema, loading strategy | `docs/architecture/api.md` |
| Component and feature specs | `docs/design/` |
| ADRs | `docs/adr/` |
| Implementation calls log | `docs/decisions/implementation-calls.md` |
| Development sequence and phase status | `docs/roadmap.md` |
| Spike scaffold references | `.claude/skills/artifact-standards/` |
| Confirmed feel values | `.claude/skills/artifact-standards/feel-values.md` |

`docs/architecture.md` is imported into every session via `@./docs/architecture.md` in `AGENTS.md`. Everything else is consulted on demand.

---

## Branching

`feature → dev → main`. Feature branches always cut from `dev`. PRs always target `dev`. `dev → main` is an explicit promotion step, never implicit.

Skill changes are validated with `skill-eval` before a PR is opened. Artifact changes are verified in the browser before a PR is opened.

---

## Lineage

The spike protocol is a variant of the scientific method applied to UI development — isolate one variable, observe it in controlled conditions, record the result before moving on. The adapter contract lifecycle is a variant of ports-and-adapters (Alistair Cockburn, ~2005) with a Consumer-Driven Contracts influence: contracts are not authoritative until tested against real integration behavior, not just declared intent. The three-stage promotion model with conservative reversion is stricter than common practice in hexagonal architecture teams.

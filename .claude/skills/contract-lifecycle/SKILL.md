---
name: contract-lifecycle
description: Adapter contract lifecycle for ports-and-adapters architecture. Adapted from Consumer-Driven Contracts. Defines provisional/built/verified stages with reversion-on-change discipline. Auto-invokes when a component's contract status changes (provisional → built, built → verified, or verified → built on reversion), or when debugging integration failures between spiked components.
---

# Contract Lifecycle

Governs how adapter contracts are recorded, promoted, and protected across the three-stage lifecycle: provisional → built → verified. Also defines the integration debugging protocol for tracing failures at adapter boundaries once spikes are assembled.

---

## Lineage

This project uses a variant of **hexagonal architecture** (Alistair Cockburn, ~2005), also called ports and adapters. The application core is isolated from external dependencies — UI, databases, third-party services, APIs — via interfaces called *ports*, with concrete implementations called *adapters*. The core never calls external dependencies directly; it calls a port, and an adapter fulfills the contract.

The adapter terminology throughout this project — "the app never calls external tools directly," named adapter hooks, formal contract recording — is straight from this tradition.

The **contract lifecycle** (provisional → built → verified, with reversion-on-change) is this project's contribution beyond vanilla hexagonal architecture. Most teams using ports and adapters treat contracts as informally evolving until they crystallize. The three-stage promotion model with conservative reversion is more rigorous than common practice, adapted from **Consumer-Driven Contracts** — the principle that a contract is not authoritative until tested against real integration behavior, not just declared intent.

---

## Lifecycle Stages

**Provisional → Built → Verified**

**Provisional**
Contract is drafted during or after spike implementation. Lives in `docs/_progress.md` session notes under the relevant component. Subject to revision as adjacent spikes reveal new requirements. No consumer should treat a provisional contract as stable.

**Built**
Component implementation exists and conforms to the contract. Contract remains in `docs/_progress.md` session notes — it has not yet been tested in integration.

**Verified**
Component has been tested in integration and the contract is confirmed stable. On promotion:
1. Contract is auto-promoted to the Adapter Contracts section of `docs/architecture.md`
2. User is alerted at promotion — this is not a silent operation

---

## Reversion Discipline

**If a verified contract changes:** the component reverts to `built` status immediately. Full re-verification is required before the updated contract can be re-promoted to `docs/architecture.md`.

This is a single conservative rule — no judgment calls about whether a change is "minor enough" to skip re-verification. The cost of unnecessary re-verification is time. The cost of a missed cascade effect is harder to recover from.

When reverting: remove the contract from `docs/architecture.md` and restore it (in updated form) to the component's session notes in `docs/_progress.md`.

---

## Recording Contracts

### Provisional contract (at spike close)

This is the handoff from spike-protocol's post-build summary. spike-protocol delegates contract recording; contract-lifecycle executes.

Record in `docs/_progress.md` session notes under the correct component ID header. Minimum fields:
- Inputs the adapter expects
- Outputs it exposes
- Known edge case behavior

### Built transition

Update component status to `built` in `docs/_progress.md`. Contract remains in session notes unchanged — no promotion or removal.

### Verified contract (at integration confirmation)

Promote the contract text from session notes to the Adapter Contracts section of `docs/architecture.md`. Update component status to `verified` in `docs/_progress.md`. Then deliver an explicit inline statement of the form:

> **Contract promoted:** [Component ID] — [adapter name] is now verified. Contract recorded in `docs/architecture.md` → Adapter Contracts.

This alert is not silent. It is the observable artifact of the promotion.

---

## Integration Debugging Protocol

When individual spikes are assembled and bugs emerge from component interactions not visible during isolated spike testing:

### Tracing

Start at the adapter boundaries. For each boundary between the affected components, confirm the adapter's output matches its stated contract. The bug lives either inside a spike (bad output) or in the wiring between spikes (correct output, misused by consumer). Do not begin re-entry until the source is located.

Provisional contracts: `docs/_progress.md` session notes under the relevant component.
Verified contracts: Adapter Contracts section of `docs/architecture.md`.

### Re-entry

Once the source spike is identified:

1. **Confirm the contract** — if provisional, confirm its current form in `docs/_progress.md` before diagnosing further.
2. **Reproduce in isolation** — rebuild the spike artifact with the failing input. Fix the bug in isolation first — do not attempt fixes inside the integrated codebase.
3. **Verify the fix** — confirm the adapter output now matches the contracted behavior. If the fix changes the contract, the component reverts to `built` and re-verification is required.
4. **Port via checklist** — apply the pre-port checklist before copying any changes into the integrated codebase.

### Pre-port Checklist

Applied before every port from an isolated spike fix back into the integration:

1. **Scope confirmation** — does the fix touch only the intended component? If it leaks into adjacent concerns, stop and reassess.
2. **Residue check** — does the isolated artifact contain test scaffolding, debug logging, or hardcoded overrides that should not be ported?
3. **Scope creep check** — did the fix introduce behavior not covered by the original spike's exit condition? If so, that behavior needs its own spike or explicit sign-off.
4. **Contract verification (before)** — confirm the adapter contract as it exists in the integration before applying changes.
5. **Contract verification (after)** — confirm the contract still holds after the port. If it changed, revert the component to `built` and begin re-verification.

### Recording Re-entry Work

Re-entry fixes are recorded by amending the existing session notes in `docs/_progress.md` under the relevant component — not as a new entry. The debugging trail lives in the conversation history; the session notes reflect the current true state after the fix.

---

## Exit Condition

An adapter contract operation is complete when:

**Provisional recording (handoff from spike-protocol):**
1. Contract is written to `docs/_progress.md` session notes under the correct component ID header
2. Inputs, outputs, and known edge case behavior are all stated

**Built transition:**
1. Component status updated to `built` in `docs/_progress.md`
2. Contract remains in session notes unchanged — no promotion or removal

**Promotion to verified:**
1. Contract text is present in the Adapter Contracts section of `docs/architecture.md`
2. An explicit inline promotion statement was delivered naming the component, adapter, and destination (see Recording Contracts — Verified contract for the required format)
3. Component status in `docs/_progress.md` is updated to `verified`

**Reversion:**
1. Contract is removed from `docs/architecture.md`
2. Updated contract is recorded in `docs/_progress.md` session notes under the component ID
3. Component status is set back to `built`

**Integration debugging:**
1. Bug source located at an adapter boundary and stated before re-entry begins
2. Fix developed and verified in an isolated spike artifact
3. Each of the five pre-port checklist items confirmed inline in chat before the port proceeds
4. Session notes in `docs/_progress.md` amended to reflect current component state after the fix
5. If the fix changed a verified contract: reversion sub-condition above is satisfied

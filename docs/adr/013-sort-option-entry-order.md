# ADR-013 — Sort Option Entry Order Encoding

**Date:** 2026-05-07  
**Status:** Accepted

## Context

The `sort_options` field in `SpectrumResponse` was established in the A2 contract to support client-side reordering of spectrum entries along alternative axes. The field carried a placeholder type (`unknown[]`) deferred post-MDS. With Phase 3 complete, the shape needed resolution.

Two approaches were considered for encoding sort order in a machine-readable way:

**Option A — Explicit entry ID array per option.** Each `SortOption` includes an `entry_order: string[]` — an ordered list of entry IDs reflecting the desired sequence. Claude generates this ordering when it generates the sort options alongside the spectrum.

**Option B — Numeric sort key per entry per option.** Each entry carries per-option sort keys (e.g. `sort_keys: { [optionId]: number }`), and the client sorts by the key for the selected option.

## Decision

Option A: each `SortOption` is `{ label: string, description: string, entry_order: string[] }`.

Sort options are intellectually curated, not mechanically derivable from entry properties. Claude already understands the semantics of each reordering at generation time — which vehicle was invented first, which governance system requires the most interpersonal trust. Asking Claude to supply an explicit ordered sequence is more reliable than generating a numeric rank the client would re-sort by.

Option B requires either a predictable sort key (not possible for semantic orderings) or Claude generating a rank per entry per option — equivalent work but less direct. It also couples the entry schema to a variable number of sort options.

## Consequences

- `SortOption` is `{ label: string, description: string, entry_order: string[] }`, defined in `lib/spectrum/types.ts`.
- `spectrum.sortOptions: SortOption[]` replaces `unknown[]` in state.
- `spectrum.activeSort: SortOption | null` tracks the currently applied sort and drives the axis-area indicator in the UI. `null` means the default axis order is active.
- `APPLY_SORT` reorders the `entries` array by the provided ID sequence, updates `spectrum.anchorPosition` to the anchor's new array index + 1, and sets `spectrum.activeSort`.
- `CLEAR_SORT` restores `entries` by sorting on `entry.position` ascending (the position field is never mutated by sort — it always reflects the original axis position and is the stable restore key).
- The client-side reorder is defensive: any entry present in state but absent from `entry_order` is appended at the end rather than lost.
- Mock responses carry populated `sort_options` arrays to support UI development and spike testing.
- Token cost increase per A2 call is minimal: 3 arrays of ~10 short entry ID strings.

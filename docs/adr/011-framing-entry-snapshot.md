# 011 — FramingEntry includes spectrumSnapshot for framing restoration

Date: —
Status: accepted
Applies to: S2

## Context

The app supports framing history navigation. Switching to a historical framing must restore the full spectrum view — `system`, `axis`, `anchorPosition`, `isExtreme`, `thumbnail`, `reframeSuggestions`, and `sortOptions`. Without storing the spectrum alongside the framing, restoration would require a new API call or lose the original state.

## Decision

`FramingEntry` in the `framingHistory` slice includes a `spectrumSnapshot` — a full copy of the `spectrum` slice at the time the framing was created. The snapshot includes all spectrum fields except `loadingStatus`. A restored framing is already loaded by definition; including `loadingStatus` in the snapshot would be misleading.

## Consequences

Switching framings restores the full spectrum state from the snapshot with no additional API call. The snapshot must be taken at framing creation time, not at any subsequent mutation. `loadingStatus` at restoration is always `loaded`.

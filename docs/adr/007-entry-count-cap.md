# 007 — ENTRY_COUNT is a cap and default, not a fixed output

Date: —
Status: accepted
Applies to: S1, all components

## Context

`ENTRY_COUNT` is defined as a constant, which risks components treating it as the guaranteed number of entries in every spectrum. Claude determines the appropriate spectrum length — some concepts may have fewer natural entries than the maximum.

## Decision

`ENTRY_COUNT` is a maximum cap and prompt hint. All components derive the actual entry count dynamically from `entries.length` — never from `ENTRY_COUNT` directly. Hardcoding `ENTRY_COUNT` as the expected entry count is a bug.

## Consequences

Components must handle variable-length entry arrays (3 to `ENTRY_COUNT`). The fixture controls (array size slider, 3–15) exercise this invariant during spike evaluation. Any component that assumes a fixed count will fail against real API responses.
